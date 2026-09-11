namespace FFmpegMagick.Services.Contracts;

public interface IDownloadService
{
    Task DownloadFileAsync(
        string url,
        string destinationPath,
        IProgress<double>? progress = null,
        int maxRetries = 3,
        int retryDelayMilliseconds = 1000,
        CancellationToken cancellationToken = default);
}
