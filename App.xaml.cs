using System;
using System.IO;
using System.Net.Http;
using System.Threading;
using System.Windows;
using FFmpegMagick.Services.Contracts;
using FFmpegMagick.Services.Implementations;
using FFmpegMagick.ViewModels;
using FFmpegMagick.ViewModels.Pages;
using FFmpegMagick.Views;
using FFmpegMagick.Views.Pages;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Wpf.Ui;
using Wpf.Ui.Abstractions;

namespace FFmpegMagick;

public partial class App : Application
{
    private const string MutexName = "FFmpegMagick_SingleInstance_App_Mutex";
    private static Mutex? _singleInstanceMutex;

    private static readonly IHost _host = Host.CreateDefaultBuilder()
        .ConfigureServices((_, services) =>
        {
            // Базовые сервисы
            services.AddSingleton<HttpClient>();

            // WPF-UI сервисы
            services.AddSingleton<INavigationService, NavigationService>();
            services.AddSingleton<INavigationViewPageProvider, PageService>();

            // Сервисы бизнес-логики (AOT-совместимые регистрации)
            services.AddSingleton<IProcessRunnerService, ProcessRunnerService>();
            services.AddSingleton<IDownloadService, DownloadService>();
            services.AddSingleton<IArchiveService, ArchiveService>();
            services.AddSingleton<IRegistryService, RegistryService>();
            services.AddSingleton<IUpdateService, UpdateService>();
            services.AddSingleton<IFileContextService, FileContextService>();

            // ViewModels
            services.AddSingleton<MainWindowViewModel>();
            services.AddTransient<ImagesViewModel>();
            services.AddTransient<SettingsViewModel>();

            // Views и Pages
            services.AddSingleton<MainWindow>();
            services.AddTransient<ImagesPage>();
            services.AddTransient<SettingsPage>();
        })
        .Build();

    public static T GetService<T>() where T : class => _host.Services.GetRequiredService<T>();

    protected override async void OnStartup(StartupEventArgs e)
    {
        // Глобальная обработка исключений в UI-потоке
        DispatcherUnhandledException += (s, args) =>
        {
            MessageBox.Show(
                $"Произошла ошибка в приложении:\n\n{args.Exception.Message}\n\n{args.Exception.StackTrace}",
                "Ошибка FFmpegMagick",
                MessageBoxButton.OK,
                MessageBoxImage.Error);
            args.Handled = true;
        };

        AppDomain.CurrentDomain.UnhandledException += (s, args) =>
        {
            if (args.ExceptionObject is Exception ex)
            {
                MessageBox.Show(
                    $"Критическая ошибка:\n\n{ex.Message}\n\n{ex.StackTrace}",
                    "Критическая ошибка FFmpegMagick",
                    MessageBoxButton.OK,
                    MessageBoxImage.Error);
            }
        };

        // Проверка аргументов командной строки
        foreach (string arg in e.Args)
        {
            if (arg.Equals("/test", StringComparison.OrdinalIgnoreCase))
            {
                new ProcessRunnerService().ExecuteFireAndForget("ffplay \"F:\\Download\\Без названия (5).mp4\"");
                Shutdown();
                return;
            }
        }

        // Проверка одиночного экземпляра через системный Mutex
        _singleInstanceMutex = new Mutex(true, MutexName, out bool isNewInstance);
        if (!isNewInstance)
        {
            MessageBox.Show("Приложение уже запущено!", "FFmpegMagick", MessageBoxButton.OK, MessageBoxImage.Information);
            Shutdown();
            return;
        }

        await _host.StartAsync();

        var mainWindow = _host.Services.GetRequiredService<MainWindow>();
        mainWindow.Show();

        base.OnStartup(e);
    }

    protected override async void OnExit(ExitEventArgs e)
    {
        try
        {
            await _host.StopAsync();
            _host.Dispose();
        }
        catch
        {
            // Ignore during shutdown
        }

        if (_singleInstanceMutex != null)
        {
            try
            {
                _singleInstanceMutex.ReleaseMutex();
            }
            catch { }
            _singleInstanceMutex.Dispose();
        }

        base.OnExit(e);
    }
}
