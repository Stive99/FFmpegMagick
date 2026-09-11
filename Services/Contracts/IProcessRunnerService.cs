namespace FFmpegMagick.Services.Contracts;

public interface IProcessRunnerService
{
    ValueTask<int> ExecuteAsync(string command, CancellationToken cancellationToken = default);
    ValueTask<int> RunExecutableAsync(string fileName, string arguments, CancellationToken cancellationToken = default);
    void ExecuteFireAndForget(string command);
}
