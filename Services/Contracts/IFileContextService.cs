using System.Collections.ObjectModel;

namespace FFmpegMagick.Services.Contracts;

public interface IFileContextService
{
    ObservableCollection<string> Files { get; }
    bool AddFile(string filePath);
    int AddFiles(IEnumerable<string> filePaths);
    void Clear();
    bool IsAllowedExtension(string extension);
}
