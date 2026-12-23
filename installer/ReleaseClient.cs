using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

namespace SteamNext.Setup
{
    internal sealed class PublishedRelease
    {
        internal Version Version;
        internal Uri Package;
        internal string Digest;
        internal string Notes;
    }

    internal static class ReleaseClient
    {
        private static readonly string[] AssetHosts =
            { "github.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com" };

        internal static Task<PublishedRelease> Latest()
        {
            return Task.Run(() =>
            {
                var url = new Uri("https://api.github.com/repos/" + BuildInfo.Repository + "/releases/latest");
                var data = Data.Json(Data.Text(Fetch(url, new[] { "api.github.com" }, 512 * 1024)));
                return Parse(data);
            });
        }

        internal static PublishedRelease Parse(Dictionary<string, object> data)
        {
            var tag = Data.Get(data, "tag_name") as string;
            if (tag == null || !tag.StartsWith("v", StringComparison.Ordinal) ||
                !Object.Equals(Data.Get(data, "draft"), false) ||
                !Object.Equals(Data.Get(data, "prerelease"), false))
                throw new InvalidDataException("The latest response is not a stable Steam Next release.");
            var version = Data.VersionOf(tag.Substring(1));
            var assets = Data.Get(data, "assets") as object[] ?? new object[0];
            var expected = new Uri("https://github.com/" + BuildInfo.Repository + "/releases/download/" +
                tag + "/SteamNext.zip");
            var candidates = assets.OfType<Dictionary<string, object>>()
                .Where(asset => Data.Get(asset, "name") as string == "SteamNext.zip").ToArray();
            if (candidates.Length != 1) throw new InvalidDataException("The GitHub release does not contain a unique package.");
            var entry = candidates[0];
            var digest = Data.Get(entry, "digest") as string;
            if (Data.Get(entry, "browser_download_url") as string != expected.AbsoluteUri ||
                Data.Get(entry, "state") as string != "uploaded" ||
                digest == null || !Regex.IsMatch(digest, @"\Asha256:[0-9A-Fa-f]{64}\z"))
                throw new InvalidDataException("GitHub did not supply a valid SHA-256 for the expected asset.");
            return new PublishedRelease {
                Version = version, Package = expected, Digest = digest.Substring(7),
                Notes = Data.Get(data, "body") as string ?? ""
            };
        }

        internal static Task<ThemePackage> Download(PublishedRelease release)
        {
            return Task.Run(() => ValidateDownload(release, Fetch(release.Package, AssetHosts, Data.MaxArchive)));
        }

        internal static ThemePackage ValidateDownload(PublishedRelease release, byte[] bytes)
        {
            if (!Data.MatchesHash(bytes, release.Digest))
                throw new InvalidDataException("The downloaded ZIP failed the SHA-256 check.");
            var package = ThemePackage.ReadZip(bytes);
            if (!package.Version.Equals(release.Version))
                throw new InvalidDataException("The downloaded theme does not match the release tag.");
            return package;
        }

        internal static byte[] FetchMillennium()
        {
            return Fetch(new Uri(MillenniumSetup.Download), AssetHosts, Data.MaxArchive);
        }

        private static byte[] Fetch(Uri address, string[] allowed, int limit)
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            for (var redirect = 0; redirect < 4; redirect++)
            {
                if (address.Scheme != Uri.UriSchemeHttps || !address.IsDefaultPort ||
                    address.UserInfo.Length != 0 || !allowed.Contains(address.Host))
                    throw new InvalidDataException("GitHub returned a URL outside the authorized hosts.");
                var request = (HttpWebRequest)WebRequest.Create(address);
                request.AllowAutoRedirect = false;
                request.UserAgent = "Steam-Next-Setup/" + BuildInfo.SetupVersion;
                request.Timeout = 15000;
                request.ReadWriteTimeout = 15000;
                using (var response = (HttpWebResponse)request.GetResponse())
                {
                    int status = (int)response.StatusCode;
                    if (status >= 300 && status < 400)
                    {
                        var location = response.Headers[HttpResponseHeader.Location];
                        if (String.IsNullOrEmpty(location))
                            throw new InvalidDataException("GitHub returned an incomplete redirect.");
                        address = new Uri(address, location);
                        continue;
                    }
                    if (status != 200 || response.ContentLength > limit)
                        throw new InvalidDataException("GitHub returned an invalid download.");
                    using (var stream = response.GetResponseStream()) return Data.Read(stream, limit);
                }
            }
            throw new IOException("The GitHub download redirected too many times.");
        }
    }
}
