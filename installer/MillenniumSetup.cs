using System;
using System.Diagnostics;
using System.IO;
using System.Threading.Tasks;

namespace SteamNext.Setup
{
    internal static class MillenniumSetup
    {
        // Pin the reviewed installer, not the framework version chosen in its official UI.
        internal const string Download = "https://github.com/SteamClientHomebrew/Installer/releases/download/v1.12.1/MillenniumInstaller-Windows.exe";
        private const string Digest = "1a3baf49f20c321bdcc9421f5b7aab8c1e8a33792c93086463d148b502c1be3d";

        internal static void Validate(byte[] bytes)
        {
            if (!Data.MatchesHash(bytes, Digest))
                throw new InvalidDataException("Millennium installer SHA-256 mismatch.");
        }

        internal static bool Needed(SetupState state)
        {
            return state.HasSteam && state.Readiness == SetupReadiness.NoMillennium;
        }

        internal static bool CanContinue(SetupState state)
        {
            return state.Readiness == SetupReadiness.Ready && state.Health == ThemeHealth.Absent;
        }

        internal static bool RunOfficial(string root)
        {
            var bytes = ReleaseClient.FetchMillennium();
            Validate(bytes);
            if (Desktop.SteamRunning() || !Needed(SetupState.Inspect(root))) return false;
            var temp = Paths.Child(Path.GetTempPath(), "SteamNext-" + Guid.NewGuid().ToString("N"));
            Directory.CreateDirectory(temp);
            var exe = Paths.Child(temp, "MillenniumInstaller-Windows.exe");
            var created = false;
            try
            {
                using (var output = new FileStream(exe, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                {
                    created = true;
                    output.Write(bytes, 0, bytes.Length);
                }
                // Hold a read-only handle from the final integrity check through execution.
                using (var input = new FileStream(exe, FileMode.Open, FileAccess.Read, FileShare.Read))
                {
                    Validate(Data.Read(input, Data.MaxArchive));
                    using (var process = Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = temp }))
                    {
                        if (process == null) return false;
                        process.WaitForExit();
                        return process.ExitCode == 0;
                    }
                }
            }
            finally
            {
                try
                {
                    if (created) File.Delete(exe);
                    Directory.Delete(temp, false);
                }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
        }

        internal static async Task<SetupState> WaitForInitialization(string root)
        {
            // Finish starts Steam. Wait only for the selected installation, never for a different library.
            for (int attempt = 0; attempt < 60; attempt++)
            {
                var state = SetupState.Inspect(root);
                if (state.Readiness != SetupReadiness.Invalid || !SteamFolder.Compatible(state.Framework))
                    return state;
                await Task.Delay(500);
            }
            return SetupState.Inspect(root);
        }
    }
}
