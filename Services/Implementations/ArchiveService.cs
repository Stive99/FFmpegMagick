using System;
using System.IO;
using System.Linq;
using System.IO.Compression;
using System.Threading;
using System.Threading.Tasks;
using FFmpegMagick.Services.Contracts;
using SharpCompress.Archives;
using SharpCompress.Archives.SevenZip;
using SharpCompress.Common;
using SharpCompress.Readers;

namespace FFmpegMagick.Services.Implementations;

public sealed class ArchiveService : IArchiveService
{
    public async Task ExtractArchiveAsync(
        string archiveFilePath,
        string targetDirectory,
        IProgress<double>? progress = null,
        CancellationToken cancellationToken = default)
    {
        if (!File.Exists(archiveFilePath))
        {
            throw new FileNotFoundException("Архивный файл не найден", archiveFilePath);
        }

        if (!Directory.Exists(targetDirectory))
        {
            Directory.CreateDirectory(targetDirectory);
        }

        string extension = Path.GetExtension(archiveFilePath).ToLowerInvariant();

        await Task.Run(() =>
        {
            if (extension == ".zip")
            {
                ExtractZip(archiveFilePath, targetDirectory, progress, cancellationToken);
            }
            else if (extension == ".7z")
            {
                Extract7Zip(archiveFilePath, targetDirectory, progress, cancellationToken);
            }
            else
            {
                throw new NotSupportedException($"Формат архива '{extension}' не поддерживается.");
            }
        }, cancellationToken).ConfigureAwait(false);
    }

    private static void ExtractZip(
        string archiveFilePath,
        string targetDirectory,
        IProgress<double>? progress,
        CancellationToken cancellationToken)
    {
        using var archive = ZipFile.OpenRead(archiveFilePath);
        int total = archive.Entries.Count;
        int current = 0;

        foreach (var entry in archive.Entries)
        {
            cancellationToken.ThrowIfCancellationRequested();

            string destinationPath = Path.GetFullPath(Path.Combine(targetDirectory, entry.FullName));
            if (!destinationPath.StartsWith(Path.GetFullPath(targetDirectory), StringComparison.OrdinalIgnoreCase))
            {
                continue; // Защита от уязвимости Zip Slip
            }

            if (string.IsNullOrEmpty(entry.Name))
            {
                Directory.CreateDirectory(destinationPath);
            }
            else
            {
                string? parent = Path.GetDirectoryName(destinationPath);
                if (!string.IsNullOrEmpty(parent))
                {
                    Directory.CreateDirectory(parent);
                }

                entry.ExtractToFile(destinationPath, overwrite: true);
            }

            current++;
            if (total > 0)
            {
                progress?.Report(Math.Round((double)current / total * 100, 1));
            }
        }
    }

    private static void Extract7Zip(
        string archiveFilePath,
        string targetDirectory,
        IProgress<double>? progress,
        CancellationToken cancellationToken)
    {
        using var archive = SevenZipArchive.OpenArchive(archiveFilePath, new ReaderOptions());
        var entries = archive.Entries.Where(e => !e.IsDirectory).ToList();
        int total = entries.Count;
        int current = 0;

        foreach (var entry in entries)
        {
            cancellationToken.ThrowIfCancellationRequested();

            entry.WriteToDirectory(targetDirectory, new ExtractionOptions
            {
                ExtractFullPath = true,
                Overwrite = true
            });

            current++;
            if (total > 0)
            {
                progress?.Report(Math.Round((double)current / total * 100, 1));
            }
        }
    }
}
