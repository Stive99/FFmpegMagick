using System;
using System.IO;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using FFmpegMagick.Services.Contracts;

namespace FFmpegMagick.Services.Implementations;

public sealed class FileContextService : IFileContextService
{
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".tiff"
    };

    public ObservableCollection<string> Files { get; } = [];

    public bool IsAllowedExtension(string extension) => AllowedExtensions.Contains(extension);

    public bool AddFile(string filePath)
    {
        if (string.IsNullOrWhiteSpace(filePath) || !File.Exists(filePath))
            return false;

        string ext = Path.GetExtension(filePath);
        if (!IsAllowedExtension(ext))
            return false;

        if (!Files.Contains(filePath))
        {
            Files.Add(filePath);
            return true;
        }

        return false;
    }

    public int AddFiles(IEnumerable<string> filePaths)
    {
        int addedCount = 0;
        foreach (var path in filePaths)
        {
            if (Directory.Exists(path))
            {
                try
                {
                    foreach (var file in Directory.EnumerateFiles(path, "*.*", SearchOption.AllDirectories))
                    {
                        if (AddFile(file)) addedCount++;
                    }
                }
                catch
                {
                    // Ignore inaccessible subdirectories
                }
            }
            else
            {
                if (AddFile(path)) addedCount++;
            }
        }
        return addedCount;
    }

    public void Clear() => Files.Clear();
}
