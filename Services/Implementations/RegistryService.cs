using System;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Win32;
using FFmpegMagick.Services.Contracts;

namespace FFmpegMagick.Services.Implementations;

public sealed class RegistryService : IRegistryService
{
    private readonly IProcessRunnerService _processRunner;

    public RegistryService(IProcessRunnerService processRunner)
    {
        _processRunner = processRunner;
    }

    public int GetUacLevel()
    {
        try
        {
            using var key = Registry.LocalMachine.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\Policies\System");
            if (key?.GetValue("EnableLUA") is { } value)
            {
                return Convert.ToInt32(value);
            }
        }
        catch
        {
            // Ignored in headless/AOT contexts
        }

        return -1;
    }

    public async ValueTask<bool> ApplyRegistrySettingsAsync(string regFileName = "ffmpegmagick.reg", CancellationToken cancellationToken = default)
    {
        string fullPath = Path.Combine(AppContext.BaseDirectory, regFileName);
        if (!File.Exists(fullPath))
        {
            if (File.Exists(regFileName))
            {
                fullPath = Path.GetFullPath(regFileName);
            }
            else
            {
                return false;
            }
        }

        int exitCode = await _processRunner.ExecuteAsync($"regedit /s \"{fullPath}\"", cancellationToken);
        return exitCode == 0;
    }
}
