using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Reflection;

namespace SteamNext.Setup
{
    internal static class Tests
    {
        private static void Require(bool condition, string message)
        {
            if (!condition) throw new Exception(message);
        }

        private static void Fails<T>(Action action) where T : Exception
        {
            try { action(); }
            catch (T) { return; }
            throw new Exception("Expected " + typeof(T).Name);
        }

        internal static int Main(string[] args)
        {
            var fixture = Path.GetFullPath(Path.Combine(Path.GetTempPath(), "steam-next-tests-" + Guid.NewGuid().ToString("N")));
            Directory.CreateDirectory(fixture);
            try
            {
                TestPackages(args[0]);
                TestLifecycle(fixture, args[0]);
                TestManager(fixture, args[0]);
                TestReleaseMetadata();
                Console.WriteLine("Installer tests passed: detection, integrity, install, update, repair, rollback, restore and uninstall.");
                return 0;
            }
            catch (Exception error)
            {
                Console.Error.WriteLine(error);
                return 1;
            }
            finally { Directory.Delete(fixture, true); }
        }

        private static void TestPackages(string file)
        {
            var external = Data.ReadFile(file, Data.MaxArchive);
            var release = ThemePackage.ReadZip(external);
            using (var resource = Assembly.GetExecutingAssembly().GetManifestResourceStream("SteamNext.Theme"))
                Require(release.Version.Equals(ThemePackage.ReadZip(Data.Read(resource, Data.MaxArchive)).Version),
                    "The installer and the offline archive must contain the same release.");
            var expectedHash = Data.Hash(external);
            external[external.Length / 2] ^= 1;
            Require(!Data.MatchesHash(external, expectedHash), "A modified release passed SHA-256.");
            Fails<InvalidDataException>(() => ThemePackage.ReadZip(Fixture("9.0.0", true)));
            Fails<InvalidDataException>(() => ThemePackage.ReadZip(Fixture("9.0.0", false, "../escape")));
            Fails<InvalidDataException>(() => ThemePackage.ReadZip(Fixture("9.0.0", false, "theme/skin.json")));
        }

        private static void TestLifecycle(string root, string release)
        {
            var executable = Path.Combine(root, "steam.exe");
            File.WriteAllText(executable, "Steam fixture");
            Fails<IOException>(() => new SteamFolder(root, false));
            var millennium = Directory.CreateDirectory(Path.Combine(root, "millennium"));
            var lib = millennium.CreateSubdirectory("lib");
            File.WriteAllText(Path.Combine(lib.FullName, "millennium.dll"), "Millennium fixture");
            var themes = millennium.CreateSubdirectory("themes");
            var priorTheme = themes.CreateSubdirectory("custom-theme");
            File.WriteAllText(Path.Combine(priorTheme.FullName, "skin.json"), "{}");
            var configDir = millennium.CreateSubdirectory("config");
            var config = Path.Combine(configDir.FullName, "config.json");
            File.WriteAllBytes(config, Data.Encode(new { themes = new { activeTheme = "custom-theme", other = new[] { 3, 7 } },
                unrelated = new { n = 123, enabled = true } }));
            var steam = new SteamFolder(root, false);
            var installer = new Installation(steam);
            var first = ThemePackage.ReadZip(Data.ReadFile(release, Data.MaxArchive));
            installer.Install(first);
            Require(installer.InstalledVersion().Equals(first.Version), "The release was not installed.");
            Require(Active(config) == ThemePackage.Id, "Steam Next was not selected.");
            var unrelated = Data.Get(Data.Json(File.ReadAllText(config)), "unrelated") as Dictionary<string, object>;
            Require(Object.Equals(Data.Get(unrelated, "enabled"), true), "Unrelated configuration was changed.");
            var beforeFault = File.ReadAllBytes(config);
            var newer = ThemePackage.ReadZip(Fixture("9.0.0", false));
            var statePath = Path.Combine(configDir.FullName, "steam-next.previous-theme.json");
            var stateBytes = File.ReadAllBytes(statePath);
            var journal = Path.Combine(millennium.FullName, ".steam-next-transaction.json");
            File.WriteAllBytes(journal, Data.Encode(new { kind = ThemePackage.Id, hadTheme = true,
                configuration = Convert.ToBase64String(beforeFault), state = Convert.ToBase64String(stateBytes) }));
            Directory.Move(steam.Theme, Path.Combine(millennium.FullName, ".steam-next-previous"));
            newer.Extract(steam.Theme);
            installer.Install(first);
            Require(!File.Exists(journal) && installer.InstalledVersion().Equals(first.Version),
                "The next setup run did not recover from an interrupted installation.");
            var failing = new Installation(steam, () => { throw new IOException("Injected failure after activation."); });
            Fails<IOException>(() => failing.Install(newer));
            Require(installer.InstalledVersion().Equals(first.Version), "A failed update did not roll back the package.");
            Require(File.ReadAllBytes(config).SequenceEqual(beforeFault), "Rollback changed the original configuration bytes.");
            installer.Install(newer);
            Require(installer.InstalledVersion().Equals(newer.Version), "The next update failed after rollback.");
            Fails<IOException>(() => installer.Install(first));
            Fails<IOException>(() => failing.Uninstall());
            Require(Active(config) == ThemePackage.Id && Directory.Exists(steam.Theme), "A failed uninstall did not roll back.");
            var unexpected = Path.Combine(steam.Theme, "user-file.txt");
            File.WriteAllText(unexpected, "user file");
            Fails<InvalidDataException>(() => installer.Uninstall());
            Require(File.Exists(unexpected), "An unrelated file was removed.");
            File.Delete(unexpected);
            installer.Uninstall();
            installer.Uninstall();
            Require(!Directory.Exists(steam.Theme) && Active(config) == "custom-theme",
                "Uninstall did not restore the prior theme.");
            installer.Install(first);
            installer.UseStockAppearance();
            Require(Active(config) == "default" && Directory.Exists(steam.Theme), "Stock appearance did not preserve the package.");
            installer.Uninstall();
            Require(Active(config) == "default", "Uninstall overrode the explicit default selection.");
            Require(File.ReadAllText(executable) == "Steam fixture" &&
                File.ReadAllText(Path.Combine(lib.FullName, "millennium.dll")) == "Millennium fixture",
                "Steam or Millennium files were modified.");
        }

        private static string Active(string path)
        {
            var themes = Data.Get(Data.Json(File.ReadAllText(path)), "themes") as Dictionary<string, object>;
            return Data.Get(themes, "activeTheme") as string;
        }

        private static void TestManager(string root, string release)
        {
            var folder = Directory.CreateDirectory(Path.Combine(root, "Games", "Steam custom")).FullName;
            Require(SetupState.Inspect(folder).Readiness == SetupReadiness.NoSteam, "An empty folder looked like Steam.");
            File.WriteAllText(Path.Combine(folder, "steam.exe"), "Steam fixture");
            Require(SteamFolder.Discover(new[] { Path.Combine(root, "Program Files (x86)", "Steam"), folder }) == folder,
                "Detection skipped the valid custom path after the invalid default.");
            Require(SetupState.Inspect(folder).Readiness == SetupReadiness.NoMillennium, "Missing Millennium was not detected.");
            Require(MillenniumSetup.Needed(SetupState.Inspect(folder)), "Missing framework must offer the official installer.");
            Fails<InvalidDataException>(() => MillenniumSetup.Validate(new byte[] { 1, 2, 3 }));
            var millennium = Directory.CreateDirectory(Path.Combine(folder, "millennium"));
            var dll = Path.Combine(millennium.CreateSubdirectory("lib").FullName, "millennium.dll");
            File.Copy(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "TestMillenniumUnsupported.dll"), dll);
            Require(SetupState.Inspect(folder).Readiness == SetupReadiness.Incompatible, "Unsupported Millennium was not blocked.");
            Require(!MillenniumSetup.Needed(SetupState.Inspect(folder)), "Never replace an existing framework automatically.");
            File.Copy(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "TestMillennium.dll"), dll, true);
            Require(SetupState.Inspect(folder).Readiness == SetupReadiness.Invalid, "Uninitialized Millennium looked ready.");
            var themes = millennium.CreateSubdirectory("themes");
            File.WriteAllText(Path.Combine(themes.CreateSubdirectory("custom-theme").FullName, "skin.json"), "{}");
            var config = Path.Combine(millennium.CreateSubdirectory("config").FullName, "config.json");
            var initializing = MillenniumSetup.WaitForInitialization(folder);
            Require(!initializing.IsCompleted, "Setup did not wait for the first Steam launch.");
            File.WriteAllBytes(config, Data.Encode(new { themes = new { activeTheme = "custom-theme" }, change = 0 }));
            var state = SetupState.Inspect(folder);
            Require(state.Readiness == SetupReadiness.Ready && state.Health == ThemeHealth.Absent, "A compatible clean installation was not detected.");
            Require(!MillenniumSetup.Needed(state) && MillenniumSetup.CanContinue(initializing.GetAwaiter().GetResult()),
                "A newly initialized framework should proceed to theme installation.");
            var steam = state.Folder;
            var installer = new Installation(steam);
            var first = ThemePackage.ReadZip(Data.ReadFile(release, Data.MaxArchive));
            var newer = ThemePackage.ReadZip(Fixture("9.0.0", false));
            installer.Install(first, false, true);
            Require(!MillenniumSetup.CanContinue(SetupState.Inspect(folder)), "An existing theme must not be overwritten by the assistant.");
            Require(installer.HasCheckpoint && installer.ActiveTheme() == "custom-theme", "Side-by-side install selected the new theme.");
            installer.Rollback();
            Require(installer.InstalledVersion() == null && installer.ActiveTheme() == "custom-theme", "Initial rollback did not restore a clean state.");
            installer.Rollback();
            Require(installer.InstalledVersion() == first.Version, "The initial backup cannot be switched back.");
            installer.ActivateInstalled();
            Require(SetupState.Inspect(folder).Active, "Activation did not select the existing theme.");
            installer.Install(first, true, true);
            var checkpoint = Path.Combine(steam.Config, "steam-next.rollback.json");
            var previous = File.ReadAllBytes(checkpoint);
            var failing = new Installation(steam, () => { throw new UnauthorizedAccessException("Fixture permissions failure."); });
            Fails<UnauthorizedAccessException>(() => failing.Install(newer, true, true));
            Require(File.ReadAllBytes(checkpoint).SequenceEqual(previous), "A failed update replaced the last valid checkpoint.");
            installer.Install(newer, true, true);
            File.WriteAllBytes(config, Data.Encode(new { themes = new { activeTheme = ThemePackage.Id }, change = 37 }));
            var js = Path.Combine(steam.Theme, "library.js");
            File.Delete(js);
            Require(SetupState.Inspect(folder).Health == ThemeHealth.Damaged, "A missing theme file was not detected.");
            Fails<InvalidDataException>(() => installer.Install(newer));
            installer.Install(newer, true, true, true);
            Require(SetupState.Inspect(folder).Health == ThemeHealth.Installed, "Repair did not restore package integrity.");
            File.WriteAllText(js, "corrupted fixture");
            installer.Rollback();
            Require(installer.InstalledVersion() == first.Version, "Rollback after corruption did not restore the previous package.");
            Require(Object.Equals(Data.Get(Data.Json(File.ReadAllText(config)), "change"), 37), "Manual rollback reverted unrelated changes.");
            installer.UseStockAppearance();
            Require(installer.ActiveTheme() == "default" && installer.InstalledVersion() == first.Version, "Stock appearance removed the installed theme.");
            installer.ActivateInstalled();
            installer.Uninstall(true);
            Require(installer.ActiveTheme() == "default" && installer.InstalledVersion() == null && installer.HasCheckpoint,
                "Uninstall did not retain the optional backup and restore stock appearance.");
            installer.ForgetCheckpoint();
            Require(!installer.HasCheckpoint, "The optional cleanup did not remove the backup.");
        }

        private static void TestReleaseMetadata()
        {
            var url = "https://github.com/" + BuildInfo.Repository + "/releases/download/v9.0.0/SteamNext.zip";
            var asset = new { name = "SteamNext.zip", state = "uploaded", browser_download_url = url,
                digest = "sha256:" + new string('a', 64) };
            var valid = new { tag_name = "v9.0.0", draft = false, prerelease = false, assets = new[] { asset }, body = "Notes for update." };
            var published = ReleaseClient.Parse(Data.Json(Data.Text(Data.Encode(valid))));
            Require(published.Version.Major == 9 && published.Notes == valid.body,
                "The updater rejected a stable release from the configured repository.");
            var invalid = new { tag_name = "v9.0.0", draft = false, prerelease = false, assets = new[] {
                new { name = asset.name, state = asset.state, browser_download_url = "https://example.org/SteamNext.zip",
                digest = asset.digest } } };
            Fails<InvalidDataException>(() => ReleaseClient.Parse(Data.Json(Data.Text(Data.Encode(invalid)))));
            var downloaded = Fixture("9.0.0", false);
            Fails<InvalidDataException>(() => ReleaseClient.ValidateDownload(published, downloaded));
            published.Digest = Data.Hash(downloaded);
            Require(ReleaseClient.ValidateDownload(published, downloaded).Version == published.Version, "A verified download was rejected.");
            published.Version = new Version(9, 1, 0);
            Fails<InvalidDataException>(() => ReleaseClient.ValidateDownload(published, downloaded));
        }

        private static byte[] Fixture(string version, bool tampered, string extra = null)
        {
            var files = new Dictionary<string, byte[]>();
            foreach (var name in ThemePackage.Files.Where(name => name != "manifest.json"))
                files[name] = Data.Utf8.GetBytes(name + " fixture");
            files["skin.json"] = Data.Encode(new { version = version });
            files["manifest.json"] = Data.Encode(new { id = ThemePackage.Id, version = version,
                sha256 = files.ToDictionary(entry => entry.Key, entry => Data.Hash(entry.Value)) });
            if (tampered) files["library.js"][0] ^= 1;
            using (var result = new MemoryStream())
            {
                using (var zip = new ZipArchive(result, ZipArchiveMode.Create, true))
                {
                    foreach (var entry in files)
                        using (var stream = zip.CreateEntry("theme/" + entry.Key).Open())
                            stream.Write(entry.Value, 0, entry.Value.Length);
                    if (extra != null) zip.CreateEntry(extra);
                }
                return result.ToArray();
            }
        }
    }
}
