using System.Windows.Controls;
using FFmpegMagick.ViewModels.Pages;
using Wpf.Ui.Abstractions.Controls;

namespace FFmpegMagick.Views.Pages;

public partial class SettingsPage : Page, INavigableView<SettingsViewModel>
{
    public SettingsViewModel ViewModel { get; }

    public SettingsPage(SettingsViewModel viewModel)
    {
        ViewModel = viewModel;
        DataContext = viewModel;

        InitializeComponent();
    }
}
