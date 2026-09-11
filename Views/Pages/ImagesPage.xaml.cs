using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Media;
using FFmpegMagick.ViewModels.Pages;
using Wpf.Ui.Abstractions.Controls;

namespace FFmpegMagick.Views.Pages;

public partial class ImagesPage : Page, INavigableView<ImagesViewModel>
{
    public ImagesViewModel ViewModel { get; }

    public ImagesPage(ImagesViewModel viewModel)
    {
        ViewModel = viewModel;
        DataContext = viewModel;

        InitializeComponent();
    }

    private void DropBorder_DragEnter(object sender, DragEventArgs e)
    {
        if (e.Data.GetDataPresent(DataFormats.FileDrop))
        {
            e.Effects = DragDropEffects.Copy;
            DropBorder.BorderBrush = (Brush)FindResource("AccentTextFillColorPrimaryBrush");
        }
        else
        {
            e.Effects = DragDropEffects.None;
        }
        e.Handled = true;
    }

    private void DropBorder_DragLeave(object sender, DragEventArgs e)
    {
        DropBorder.BorderBrush = (Brush)FindResource("ControlStrokeColorDefaultBrush");
        e.Handled = true;
    }

    private void DropBorder_Drop(object sender, DragEventArgs e)
    {
        DropBorder.BorderBrush = (Brush)FindResource("ControlStrokeColorDefaultBrush");
        if (e.Data.GetDataPresent(DataFormats.FileDrop))
        {
            if (e.Data.GetData(DataFormats.FileDrop) is string[] files)
            {
                ViewModel.HandleDrop(files);
            }
        }
        e.Handled = true;
    }

    private void DropBorder_MouseLeftButtonUp(object sender, MouseButtonEventArgs e)
    {
        if (ViewModel.AddFilesCommand.CanExecute(null))
        {
            ViewModel.AddFilesCommand.Execute(null);
        }
    }
}
