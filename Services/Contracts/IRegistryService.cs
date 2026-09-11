namespace FFmpegMagick.Services.Contracts;

public interface IRegistryService
{
    int GetUacLevel();
    ValueTask<bool> ApplyRegistrySettingsAsync(string regFileName = "ffmpegmagick.reg", CancellationToken cancellationToken = default);
}
