using System;
using System.IO;
using System.Linq;
using System.Collections.ObjectModel;
using System.Threading;
using System.Threading.Tasks;
using CommunityToolkit.Mvvm.ComponentModel;
using CommunityToolkit.Mvvm.Input;
using FFmpegMagick.Services.Contracts;
using Microsoft.Win32;

namespace FFmpegMagick.ViewModels.Pages;

public sealed partial class ImagesViewModel : ObservableObject
{
    private readonly IFileContextService _fileContext;
    private readonly IProcessRunnerService _processRunner;

    public ObservableCollection<string> Files => _fileContext.Files;

    [ObservableProperty]
    private string? _selectedFile;

    [ObservableProperty]
    [NotifyCanExecuteChangedFor(nameof(Resize512Command))]
    [NotifyCanExecuteChangedFor(nameof(ClearFilesCommand))]
    private bool _isProcessing;

    [ObservableProperty]
    private string _statusMessage = "Перетащите файлы сюда или нажмите 'Выбрать файлы'";

    [ObservableProperty]
    private double _progressValue;

    [ObservableProperty]
    private bool _isProgressIndeterminate;

    public ImagesViewModel(
        IFileContextService fileContext,
        IProcessRunnerService processRunner)
    {
        _fileContext = fileContext;
        _processRunner = processRunner;
    }

    public void HandleDrop(string[] droppedPaths)
    {
        if (droppedPaths == null || droppedPaths.Length == 0) return;

        int added = _fileContext.AddFiles(droppedPaths);
        StatusMessage = added > 0
            ? $"Добавлено файлов: {added}. Всего: {Files.Count}"
            : "Файлы не добавлены (возможно, неверный формат или дубликаты)";
    }

    [RelayCommand(CanExecute = nameof(CanOperate))]
    private void AddFiles()
    {
        var dialog = new OpenFileDialog
        {
            Multiselect = true,
            Filter = "Изображения (*.png;*.jpg;*.jpeg;*.gif;*.webp)|*.png;*.jpg;*.jpeg;*.gif;*.webp|Все файлы (*.*)|*.*",
            InitialDirectory = Environment.GetFolderPath(Environment.SpecialFolder.Desktop)
        };

        if (dialog.ShowDialog() == true)
        {
            int added = _fileContext.AddFiles(dialog.FileNames);
            StatusMessage = $"Добавлено файлов: {added}. Всего: {Files.Count}";
        }
    }

    [RelayCommand(CanExecute = nameof(CanOperate))]
    private void ClearFiles()
    {
        _fileContext.Clear();
        ProgressValue = 0;
        StatusMessage = "Список файлов очищен";
    }

    [RelayCommand(CanExecute = nameof(CanOperate))]
    private async Task Resize512Async(CancellationToken cancellationToken)
    {
        if (Files.Count == 0)
        {
            StatusMessage = "Список файлов пуст!";
            return;
        }

        IsProcessing = true;
        ProgressValue = 0;
        IsProgressIndeterminate = false;

        try
        {
            var filesToProcess = Files.ToList();
            int total = filesToProcess.Count;
            int processed = 0;

            foreach (var file in filesToProcess)
            {
                cancellationToken.ThrowIfCancellationRequested();

                string? dir = Path.GetDirectoryName(file);
                string nameWithoutExt = Path.GetFileNameWithoutExtension(file);
                string ext = Path.GetExtension(file);
                string newFile = Path.Combine(dir ?? string.Empty, $"{nameWithoutExt}_512x{ext}");

                string command = $"magick convert \"{file}\" -resize 512x \"{newFile}\"";
                StatusMessage = $"Обработка: {Path.GetFileName(file)} ({processed + 1}/{total})...";

                await _processRunner.ExecuteAsync(command, cancellationToken);

                processed++;
                ProgressValue = Math.Round((double)processed / total * 100, 1);
            }

            StatusMessage = $"Успешно обработано изображений: {processed}";
        }
        catch (OperationCanceledException)
        {
            StatusMessage = "Обработка отменена пользователем";
        }
        catch (Exception ex)
        {
            StatusMessage = $"Ошибка при обработке: {ex.Message}";
        }
        finally
        {
            IsProcessing = false;
        }
    }

    private bool CanOperate() => !IsProcessing;
}
