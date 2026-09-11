using System;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FFmpegMagick.Services.Contracts;

namespace FFmpegMagick.ViewModels.Pages;

public sealed partial class SettingsViewModel : ObservableObject
{
    private readonly IDownloadService _downloadService;
    private readonly IArchiveService _archiveService;
    private readonly IRegistryService _registryService;
    private readonly IUpdateService _updateService;

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(DownloadCliCommand))]
    [NotifyCanExecuteChangedFor(nameof(CheckUpdatesCommand))]
    [NotifyCanExecuteChangedFor(nameof(ApplyContextMenuCommand))]
    private bool _isBusy;

    [ObservableProperty]
    private double _downloadProgress;

    [ObservableProperty]
    private string _statusMessage = "Готов к работе";

    [ObservableProperty]
    private string _uacLevelDescription = "Определение...";

    public SettingsViewModel(
        IDownloadService downloadService,
        IArchiveService archiveService,
        IRegistryService registryService,
        IUpdateService updateService)
    {
        _downloadService = downloadService;
        _archiveService = archiveService;
        _registryService = registryService;
        _updateService = updateService;

        UpdateUacInfo();
    }

    private void UpdateUacInfo()
    {
        int uac = _registryService.GetUacLevel();
        UacLevelDescription = uac switch
        {
            0 => "UAC Отключен (Never notify)",
            1 => "UAC Включен (Уведомлять только при изменении настроек)",
            2 => "UAC Включен (Всегда уведомлять)",
            _ => "Не удалось определить уровень UAC"
        };
    }

    [RelayCommand(CanExecute = nameof(CanExecuteAction))]
    private async Task DownloadCliAsync(CancellationToken cancellationToken)
    {
        IsBusy = true;
        DownloadProgress = 0;

        try
        {
            const string imageUrl = "https://imagemagick.org/archive/binaries/ImageMagick-7.1.1-21-portable-Q16-x64.zip";
            string archiveName = "ImageMagick.zip";
            string destinationZip = Path.Combine(AppContext.BaseDirectory, archiveName);
            string extractTarget = Environment.GetFolderPath(Environment.SpecialFolder.Windows);

            StatusMessage = "Скачивание ImageMagick Portable...";
            var downloadProgressReport = new Progress<double>(p =>
            {
                DownloadProgress = p;
                StatusMessage = $"Скачивание ImageMagick... {p}%";
            });

            await _downloadService.DownloadFileAsync(imageUrl, destinationZip, downloadProgressReport, cancellationToken: cancellationToken);

            StatusMessage = "Распаковка ImageMagick в системную директорию...";
            var extractProgressReport = new Progress<double>(p =>
            {
                DownloadProgress = p;
                StatusMessage = $"Распаковка ImageMagick... {p}%";
            });

            await _archiveService.ExtractArchiveAsync(destinationZip, extractTarget, extractProgressReport, cancellationToken);

            StatusMessage = "Установка ImageMagick завершена успешно!";
            DownloadProgress = 100;
        }
        catch (OperationCanceledException)
        {
            StatusMessage = "Операция отменена";
        }
        catch (Exception ex)
        {
            StatusMessage = $"Ошибка загрузки/распаковки: {ex.Message}";
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand(CanExecute = nameof(CanExecuteAction))]
    private async Task CheckUpdatesAsync(CancellationToken cancellationToken)
    {
        IsBusy = true;
        StatusMessage = "Проверка наличия обновлений...";
        try
        {
            var result = await _updateService.CheckForUpdatesAsync(cancellationToken);
            if (result.HasUpdate && result.DownloadUrl != null)
            {
                StatusMessage = $"Найдено обновление {result.LatestVersion}! Текущая: {result.CurrentVersion}";
            }
            else
            {
                StatusMessage = $"У вас актуальная версия программы ({result.CurrentVersion})";
            }
        }
        catch (Exception ex)
        {
            StatusMessage = $"Ошибка проверки обновлений: {ex.Message}";
        }
        finally
        {
            IsBusy = false;
        }
    }

    [RelayCommand(CanExecute = nameof(CanExecuteAction))]
    private async Task ApplyContextMenuAsync(CancellationToken cancellationToken)
    {
        IsBusy = true;
        StatusMessage = "Применение настроек контекстного меню...";
        try
        {
            bool success = await _registryService.ApplyRegistrySettingsAsync(cancellationToken: cancellationToken);
            StatusMessage = success
                ? "Пункт контекстного меню успешно добавлен!"
                : "Не удалось применить файл реестра (проверьте права администратора)";
        }
        catch (Exception ex)
        {
            StatusMessage = $"Ошибка реестра: {ex.Message}";
        }
        finally
        {
            IsBusy = false;
        }
    }

    private bool CanExecuteAction() => !IsBusy;
}
