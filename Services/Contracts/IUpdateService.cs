namespace FFmpegMagick.Services.Contracts;

public sealed record UpdateCheckResult(bool HasUpdate, Version CurrentVersion, Version? LatestVersion, string? DownloadUrl);

public interface IUpdateService
{
    Task<UpdateCheckResult> CheckForUpdatesAsync(CancellationToken cancellationToken = default);
    Task DownloadAndApplyUpdateAsync(string downloadUrl, IProgress<double>? progress = null, CancellationToken cancellationToken = default);
}
