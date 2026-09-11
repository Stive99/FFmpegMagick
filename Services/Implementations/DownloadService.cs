using System;
using System.IO;
using System.Net.Http;
using System.Buffers;
using System.Threading;
using System.Threading.Tasks;
using FFmpegMagick.Services.Contracts;

namespace FFmpegMagick.Services.Implementations;

public sealed class DownloadService : IDownloadService
{
    private readonly HttpClient _httpClient;

    public DownloadService(HttpClient? httpClient = null)
    {
        _httpClient = httpClient ?? new HttpClient();
    }

    public async Task DownloadFileAsync(
        string url,
        string destinationPath,
        IProgress<double>? progress = null,
        int maxRetries = 3,
        int retryDelayMilliseconds = 1000,
        CancellationToken cancellationToken = default)
    {
        for (int attempt = 0; attempt < maxRetries; attempt++)
        {
            try
            {
                using var response = await _httpClient.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, cancellationToken).ConfigureAwait(false);
                response.EnsureSuccessStatusCode();

                long? totalBytes = response.Content.Headers.ContentLength;
                await using var contentStream = await response.Content.ReadAsStreamAsync(cancellationToken).ConfigureAwait(false);
                
                string? directory = Path.GetDirectoryName(destinationPath);
                if (!string.IsNullOrEmpty(directory) && !Directory.Exists(directory))
                {
                    Directory.CreateDirectory(directory);
                }

                await using var fileStream = new FileStream(destinationPath, FileMode.Create, FileAccess.Write, FileShare.None, 81920, useAsync: true);

                byte[] buffer = ArrayPool<byte>.Shared.Rent(81920);
                try
                {
                    long totalRead = 0;
                    int read;
                    double lastReportedPercentage = -1;

                    while ((read = await contentStream.ReadAsync(buffer.AsMemory(0, buffer.Length), cancellationToken).ConfigureAwait(false)) > 0)
                    {
                        await fileStream.WriteAsync(buffer.AsMemory(0, read), cancellationToken).ConfigureAwait(false);
                        totalRead += read;

                        if (totalBytes.HasValue && totalBytes.Value > 0)
                        {
                            double percentage = Math.Round((double)totalRead / totalBytes.Value * 100, 1);
                            if (Math.Abs(percentage - lastReportedPercentage) >= 0.5)
                            {
                                progress?.Report(percentage);
                                lastReportedPercentage = percentage;
                            }
                        }
                    }

                    progress?.Report(100.0);
                    return;
                }
                finally
                {
                    ArrayPool<byte>.Shared.Return(buffer);
                }
            }
            catch (HttpRequestException) when (attempt < maxRetries - 1)
            {
                await Task.Delay(retryDelayMilliseconds, cancellationToken).ConfigureAwait(false);
            }
        }
    }
}
