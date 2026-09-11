using System;
using System.IO;
using System.Net.Http;
using System.Diagnostics;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using FFmpegMagick.Services.Contracts;

namespace FFmpegMagick.Services.Implementations;

public sealed partial class UpdateService : IUpdateService
{
    private const string BaseDomain = "Stive99/FFmpegMagick";
    private static readonly string ManifestUrl = $"https://raw.githubusercontent.com/{BaseDomain}/main/FFmpegMagick.csproj";

    private readonly HttpClient _httpClient;
    private readonly IDownloadService _downloadService;
    private readonly IProcessRunnerService _processRunner;

    [GeneratedRegex(@"<AssemblyVersion>(\d+\.\d+\.\d+\.\d+)</AssemblyVersion>")]
    private static partial Regex VersionRegex();

    public UpdateService(
        IDownloadService downloadService,
        IProcessRunnerService processRunner,
        HttpClient? httpClient = null)
    {
        _httpClient = httpClient ?? new HttpClient();
        _downloadService = downloadService;
        _processRunner = processRunner;
    }

    public async Task<UpdateCheckResult> CheckForUpdatesAsync(CancellationToken cancellationToken = default)
    {
        var currentVersion = typeof(UpdateService).Assembly.GetName().Version ?? new Version(1, 0, 0, 0);

        try
        {
            using var response = await _httpClient.GetAsync(ManifestUrl, cancellationToken).ConfigureAwait(false);
            if (!response.IsSuccessStatusCode)
            {
                return new UpdateCheckResult(false, currentVersion, null, null);
            }

            string content = await response.Content.ReadAsStringAsync(cancellationToken).ConfigureAwait(false);
            var match = VersionRegex().Match(content);
            if (match.Success && Version.TryParse(match.Groups[1].Value, out var latestVersion))
            {
                bool hasUpdate = latestVersion > currentVersion;
                string downloadUrl = $"https://github.com/{BaseDomain}/releases/download/{latestVersion}/FFmpegMagickUpdate.exe";
                return new UpdateCheckResult(hasUpdate, currentVersion, latestVersion, downloadUrl);
            }
        }
        catch
        {
            // Network failure or timeout
        }

        return new UpdateCheckResult(false, currentVersion, null, null);
    }

    public async Task DownloadAndApplyUpdateAsync(string downloadUrl, IProgress<double>? progress = null, CancellationToken cancellationToken = default)
    {
        string currentProcessPath = Environment.ProcessPath ?? Process.GetCurrentProcess().MainModule?.FileName ?? "FFmpegMagick.exe";
        string exeDir = Path.GetDirectoryName(currentProcessPath) ?? AppContext.BaseDirectory;
        string exeName = Path.GetFileName(currentProcessPath);
        string fileUpdate = Path.Combine(exeDir, "FFmpegMagickUpdate.exe");
        string fileOld = Path.Combine(exeDir, $"{exeName}.old");

        if (File.Exists(fileUpdate)) File.Delete(fileUpdate);
        if (File.Exists(fileOld)) File.Delete(fileOld);

        await _downloadService.DownloadFileAsync(downloadUrl, fileUpdate, progress, cancellationToken: cancellationToken).ConfigureAwait(false);

        if (File.Exists(currentProcessPath))
        {
            File.Move(currentProcessPath, fileOld);
        }

        string cmd = $"taskkill /f /im \"{exeName}\" && timeout 1 && \"{fileUpdate}\" && del \"{fileOld}\" && \"{currentProcessPath}\"";
        _processRunner.ExecuteFireAndForget(cmd);
    }
}
