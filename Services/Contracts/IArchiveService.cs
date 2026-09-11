namespace FFmpegMagick.Services.Contracts;

public interface IArchiveService
{
    Task ExtractArchiveAsync(
        string archiveFilePath,
        string targetDirectory,
        IProgress<double>? progress = null,
        CancellationToken cancellationToken = default);
}
