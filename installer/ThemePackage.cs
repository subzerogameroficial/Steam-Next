using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

namespace SteamNext.Setup
{
    internal static class Data
    {
        internal const int MaxArchive = 16 * 1024 * 1024;
        private const int MaxJson = 16 * 1024 * 1024;
        internal static readonly UTF8Encoding Utf8 = new UTF8Encoding(false, true);

        internal static Dictionary<string, object> Json(string text)
        {
            var result = new JavaScriptSerializer { MaxJsonLength = MaxJson }.DeserializeObject(text)
                as Dictionary<string, object>;
            if (result == null) throw new InvalidDataException("Expected a JSON object.");
            return result;
        }

        internal static byte[] Encode(object data)
        {
            return Utf8.GetBytes(new JavaScriptSerializer { MaxJsonLength = MaxJson }.Serialize(data) + "\n");
        }

        internal static string Text(byte[] data)
        {
            using (var reader = new StreamReader(new MemoryStream(data), Utf8))
                return reader.ReadToEnd();
        }

        internal static object Get(Dictionary<string, object> map, string key)
        {
            object value;
            return map != null && map.TryGetValue(key, out value) ? value : null;
        }

        internal static Version VersionOf(string value)
        {
            Version version;
            if (value == null || !Regex.IsMatch(value, @"\A(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)\z") ||
                !Version.TryParse(value, out version))
                throw new InvalidDataException("The package version is invalid.");
            return version;
        }

        internal static byte[] Read(Stream input, int limit)
        {
            using (var destination = new MemoryStream())
            {
                var buffer = new byte[8192];
                int count;
                while ((count = input.Read(buffer, 0, buffer.Length)) > 0)
                {
                    if (destination.Length + count > limit)
                        throw new InvalidDataException("The file exceeds the supported size.");
                    destination.Write(buffer, 0, count);
                }
                return destination.ToArray();
            }
        }

        internal static byte[] ReadFile(string path, int limit)
        {
            using (var stream = File.OpenRead(path)) return Read(stream, limit);
        }

        internal static string Hash(byte[] bytes)
        {
            using (var sha = SHA256.Create())
                return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-", "").ToLowerInvariant();
        }

        internal static bool MatchesHash(byte[] data, string hash)
        {
            return hash != null && Regex.IsMatch(hash, @"\A[0-9a-fA-F]{64}\z") &&
                String.Equals(Hash(data), hash, StringComparison.OrdinalIgnoreCase);
        }
    }

    internal sealed class ThemePackage
    {
        internal const string Id = "steam-next-library";
        internal const int MaxThemeFile = 2 * 1024 * 1024;
        internal static readonly string[] Files =
            { "skin.json", "library.css", "library.js", "friends.css", "friends.js", "manifest.json" };
        private readonly Dictionary<string, byte[]> contents;
        internal readonly Version Version;

        private ThemePackage(Dictionary<string, byte[]> contents)
        {
            this.contents = contents;
            if (!Files.All(contents.ContainsKey)) throw new InvalidDataException("The theme package is incomplete.");
            var manifest = Data.Json(Data.Text(contents["manifest.json"]));
            if (Data.Get(manifest, "id") as string != Id)
                throw new InvalidDataException("The package does not belong to Steam Next.");
            Version = Data.VersionOf(Data.Get(manifest, "version") as string);
            var hashes = Data.Get(manifest, "sha256") as Dictionary<string, object>;
            foreach (var name in Files.Where(name => name != "manifest.json"))
                if (!Data.MatchesHash(contents[name], Data.Get(hashes, name) as string))
                    throw new InvalidDataException("The SHA-256 of " + name + " does not match the manifest.");
            var skin = Data.Json(Data.Text(contents["skin.json"]));
            if (!Data.VersionOf(Data.Get(skin, "version") as string).Equals(Version))
                throw new InvalidDataException("The manifest and theme versions disagree.");
        }

        internal static ThemePackage ReadZip(byte[] bytes)
        {
            var files = new Dictionary<string, byte[]>(StringComparer.Ordinal);
            var entries = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            using (var input = new MemoryStream(bytes))
            using (var archive = new ZipArchive(input, ZipArchiveMode.Read))
            {
                foreach (var entry in archive.Entries)
                {
                    var name = entry.FullName;
                    if (!entries.Add(name)) throw new InvalidDataException("The ZIP has duplicate entries.");
                    if (name == "SteamNext-Setup.exe" || name == "INSTALL.txt" || name == "LICENSE") continue;
                    const string prefix = "theme/";
                    if (!name.StartsWith(prefix, StringComparison.Ordinal))
                        throw new InvalidDataException("The ZIP contains an unexpected entry.");
                    var themeFile = name.Substring(prefix.Length);
                    if (!Files.Contains(themeFile, StringComparer.Ordinal))
                        throw new InvalidDataException("The ZIP contains an unexpected theme file.");
                    using (var stream = entry.Open()) files.Add(themeFile, Data.Read(stream, MaxThemeFile));
                }
            }
            return new ThemePackage(files);
        }

        internal static ThemePackage ReadInstalled(string directory)
        {
            var files = new Dictionary<string, byte[]>(StringComparer.Ordinal);
            foreach (var path in CheckOwnedFiles(directory))
                files.Add(Path.GetFileName(path), Data.ReadFile(path, MaxThemeFile));
            return new ThemePackage(files);
        }

        internal static string[] CheckOwnedFiles(string directory)
        {
            var entries = Directory.GetFileSystemEntries(directory);
            foreach (var path in entries)
            {
                var name = Path.GetFileName(path);
                if (!Files.Contains(name, StringComparer.Ordinal) || Directory.Exists(path))
                    throw new InvalidDataException("The theme folder contains files Steam Next did not install.");
                Paths.Child(directory, name);
            }
            return entries;
        }

        internal static Version RepairableVersion(string directory)
        {
            CheckOwnedFiles(directory);
            foreach (var name in new[] { "manifest.json", "skin.json" })
            {
                var path = Paths.Child(directory, name);
                if (!File.Exists(path)) continue;
                try
                {
                    var data = Data.Json(Data.Text(Data.ReadFile(path, MaxThemeFile)));
                    if (Data.Get(data, "id") as string == Id ||
                        (Data.Get(data, "name") as string ?? "").StartsWith("Steam Next", StringComparison.Ordinal))
                        return Data.VersionOf(Data.Get(data, "version") as string);
                }
                catch (ArgumentException) { }
                catch (InvalidOperationException) { }
                catch (InvalidDataException) { }
            }
            throw new InvalidDataException("Steam Next could not identify this folder safely.");
        }

        internal byte[] Archive()
        {
            using (var output = new MemoryStream())
            {
                using (var archive = new ZipArchive(output, ZipArchiveMode.Create, true))
                    foreach (var entry in contents)
                        using (var stream = archive.CreateEntry("theme/" + entry.Key).Open())
                            stream.Write(entry.Value, 0, entry.Value.Length);
                return output.ToArray();
            }
        }

        internal void Extract(string directory)
        {
            Directory.CreateDirectory(directory);
            foreach (var item in contents)
                File.WriteAllBytes(Paths.Child(directory, item.Key), item.Value);
        }
    }
}
