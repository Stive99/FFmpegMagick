using CommunityToolkit.Mvvm.ComponentModel;

namespace FFmpegMagick.ViewModels;

public sealed partial class MainWindowViewModel : ObservableObject
{
    [ObservableProperty]
    private string _applicationTitle = "FFmpegMagick";
}
