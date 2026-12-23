using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace SteamNext.Setup
{
    internal sealed class SetupWindow : FixedSetupWindow
    {
        private static readonly string Repository = "https://github.com/" + BuildInfo.Repository;
        private static readonly Version EmbeddedVersion = Data.VersionOf(BuildInfo.Version);
        private readonly bool uninstallMode;
        private readonly SetupOptions options;
        private readonly Panel page;
        private readonly TextBox steamPath;
        private readonly Label hint, heading, detail, steamStatus, framework, theme, feedback, railState;
        private readonly ActionButton primary, official, update, stock, remove, more, browse, expand;
        private readonly CheckBox notify;
        private readonly StatusChip[] chips = new StatusChip[3];
        private readonly SurfaceCard advanced, statebox;
        private readonly TableLayoutPanel advancedDetails;
        private readonly Panel separator;
        private readonly Action<SetupOptions> persist;
        private readonly Func<bool> allowAutomatic;
        private readonly ProgressBar progress;
        private readonly Timer pathDelay;
        private readonly string detectedSteamPath;
        private SetupState state;
        private PublishedRelease release;
        private bool busy, changingPreference, resizing, advancedOpen = true;

        internal SetupWindow(bool uninstallMode, string initialPath = null, SetupOptions initialOptions = null,
            Action<SetupOptions> savePreferences = null, Func<bool> confirmAutomatic = null)
        {
            this.uninstallMode = uninstallMode;
            options = initialOptions ?? SetupOptions.Read();
            persist = savePreferences ?? (value => value.Save());
            allowAutomatic = confirmAutomatic ?? (() => Confirm("Ativar atualização automática?",
                "Ao iniciar o Windows, o gerenciador poderá instalar versões estáveis verificadas no GitHub quando a Steam estiver fechada. A aparência ativa será preservada."));
            Text = "Steam Next Setup " + BuildInfo.SetupVersion;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            Font = new Font("Segoe UI", 10f);
            BackColor = Palette.Background;
            ForeColor = Palette.Text;
            AutoScaleDimensions = new SizeF(96, 96);
            AutoScaleMode = AutoScaleMode.Dpi;
            StartPosition = FormStartPosition.CenterScreen;
            Size = new Size(1184, 850);

            page = new Panel { Dock = DockStyle.Fill, AutoScroll = true, BackColor = Palette.Background,
                Padding = new Padding(19, 13, 19, 3) };
            var rail = new BrandRail { Dock = DockStyle.Left, Width = 283 };
            var footer = new SetupTable { Dock = DockStyle.Bottom, Height = 30, ColumnCount = 3,
                Padding = new Padding(17, 0, 17, 0), BackColor = Palette.Background };
            footer.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
            footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
            footer.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
            var credits = Palette.Label("Projeto da comunidade, com Millennium.", 8.5f, false, Palette.Muted);
            credits.Dock = DockStyle.Fill;
            footer.Controls.Add(credits, 0, 0);
            footer.Controls.Add(Link("GitHub ↗", () => Open(Repository)), 1, 0);
            footer.Controls.Add(Link("Suporte ↗", () => Open(Repository + "/issues")), 2, 0);
            Controls.Add(page);
            Controls.Add(footer);
            Controls.Add(rail);
            Controls.Add(new SetupCaption(this));

            var mark = Place(rail, new GlyphView(SetupGlyph.Brand), 89, 48, 105, 105);
            var product = Place(rail, Palette.Label("Steam Next", 24, true), 8, 163, 266, 46);
            Center(product);
            var versionBadge = Place(rail, new StatusChip(SetupGlyph.None), 69, 218, 145, 34);
            versionBadge.Set("Tema " + BuildInfo.Version, Palette.Blue);
            var pitch = Place(rail, Palette.Label("Personalize a Steam com um tema desenvolvido para o Millennium.", 10.5f, false, Palette.Muted), 16, 266, 250, 64);
            Center(pitch);
            railState = Place(rail, Palette.Label("", 9, true), 17, 335, 249, 30);
            Center(railState);
            var license = Place(rail, new ActionButton("Licença MIT  ↗", (s, e) => License()) { Glyph = SetupGlyph.Info }, 69, 540, 145, 37);
            rail.Resize += (s, e) =>
            {
                mark.Left = (rail.Width - mark.Width) / 2;
                versionBadge.Left = (rail.Width - versionBadge.Width) / 2;
                license.Left = (rail.Width - license.Width) / 2;
                license.Top = Math.Max(3, rail.ClientSize.Height - license.Height - 24);
                product.Width = rail.Width - 2 * product.Left;
                pitch.Width = rail.Width - 2 * pitch.Left;
                railState.Width = rail.Width - 2 * railState.Left;
            };
            SizeChanged += (s, e) => rail.Width = ClientSize.Width < 1025 ? 224 : 283;

            var hero = Card(132);
            hero.Bare = true;
            var title = Place(hero, Palette.Label(uninstallMode ? "Remover o Steam Next" : "Instalação do Steam Next", 25, true), 5, 3, 550, 47);
            Stretch(title, hero, 5);
            var subtitle = Place(hero, Palette.Label("Instale, gerencie e personalize o tema da Steam com facilidade.", 11.5f, false, Palette.Muted), 7, 49, 550, 27);
            Stretch(subtitle, hero, 5);
            var statuses = Place(hero, new SetupTable { ColumnCount = 3, RowCount = 1, BackColor = Palette.Background }, 0, 87, 530, 44);
            Stretch(statuses, hero, 0);
            var icons = new[] { SetupGlyph.Steam, SetupGlyph.Millennium, SetupGlyph.Brand };
            var weights = new[] { 27, 34, 39 };
            for (int i = 0; i < chips.Length; i++)
            {
                statuses.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, weights[i]));
                chips[i] = new StatusChip(icons[i]) { Dock = DockStyle.Fill, Margin = new Padding(0, 0, i == 2 ? 0 : 10, 0) };
                statuses.Controls.Add(chips[i], i, 0);
            }

            var folder = Card(72, true);
            var folderIcon = Place(folder, new GlyphView(SetupGlyph.Folder) { Tile = true }, 15, 15, 43, 43);
            var folderTitle = Place(folder, Palette.Label("Pasta da Steam", 11.5f, true), 68, 11, 220, 25);
            hint = Place(folder, Palette.Label("", 9, false, Palette.Muted), 68, 34, 235, 23);
            var frame = Place(folder, new SurfaceCard { InheritBackdrop = true }, 310, 16, 300, 39);
            browse = Place(folder, new ActionButton("Procurar", Browse) { Glyph = SetupGlyph.Folder }, 622, 16, 125, 39);
            folder.Resize += (s, e) =>
            {
                var stack = folder.Width < 588;
                browse.Location = new Point(folder.ClientSize.Width - 14 - browse.Width, stack ? 66 : 16);
                frame.Location = new Point(stack ? 14 : 277, browse.Top);
                frame.Width = Math.Max(35, browse.Left - frame.Left - 10);
                folder.Height = stack ? 118 : 72;
                folderTitle.Width = hint.Width = stack ? folder.Width - hint.Left - 15 : frame.Left - hint.Left - 9;
                folderIcon.Top = stack ? 13 : 15;
                folderTitle.Top = stack ? 9 : 11;
            };
            steamPath = Place(frame, new TextBox { BorderStyle = BorderStyle.None, BackColor = Palette.Surface,
                ForeColor = Palette.Text, AccessibleName = "Pasta que contém steam.exe", Font = new Font("Segoe UI", 10.5f) }, 12, 9, 265, 22);
            Stretch(steamPath, frame, 12);
            EventHandler centerPath = (s, e) => steamPath.Top = Math.Max(3, (frame.ClientSize.Height - steamPath.Height) / 2);
            steamPath.SizeChanged += centerPath;
            frame.Resize += centerPath;
            centerPath(null, EventArgs.Empty);

            var requirements = Card(154, true);
            Place(requirements, Palette.Label("Requisitos e status", 12, true), 16, 10, 220, 26);
            steamStatus = Requirement(requirements, SetupGlyph.Steam, 45);
            framework = Requirement(requirements, SetupGlyph.Millennium, 76);
            theme = Requirement(requirements, SetupGlyph.Brand, 107);
            statebox = Place(requirements, new SurfaceCard { InheritBackdrop = true, Accent = Palette.Green }, 390, 38, 360, 101);
            var stateIcon = Place(statebox, new GlyphView(SetupGlyph.Millennium) { ForeColor = Palette.Green }, 13, 13, 39, 39);
            heading = Place(statebox, Palette.Label("", 11.5f, true), 65, 8, 245, 25);
            detail = Place(statebox, Palette.Label("", 9, false, Palette.Muted), 65, 34, 245, 54);
            Stretch(heading, statebox, 12);
            Stretch(detail, statebox, 12);
            official = Place(statebox, new ActionButton("Guia do Millennium ↗", (s, e) => Open(Desktop.MillenniumHelp)), 65, 66, 165, 29);
            requirements.Resize += (s, e) =>
            {
                var stack = requirements.Width < 588;
                statebox.Location = new Point(stack ? 14 : requirements.Width / 2, stack ? 139 : 38);
                statebox.Width = requirements.Width - statebox.Left - 14;
                requirements.Height = stack ? 253 : 154;
                bool hasRoom = statebox.Width >= 300;
                stateIcon.Visible = hasRoom;
                heading.Left = detail.Left = official.Left = hasRoom ? 65 : 13;
                heading.Width = detail.Width = statebox.Width - detail.Left - 12;
                foreach (var label in new[] { steamStatus, framework, theme })
                    label.Width = (stack ? requirements.Width : statebox.Left) - label.Left - 10;
            };

            var actions = Card(91);
            actions.Bare = true;
            var row = Place(actions, new SetupFlow { BackColor = Palette.Background, WrapContents = true }, 0, 0, 740, 105);
            primary = AddAction(row, "Instalar tema", SetupGlyph.Download, (s, e) => PrimaryAction(), true);
            update = AddAction(row, "Verificar atualizações", SetupGlyph.Refresh, (s, e) => CheckUpdates(false));
            stock = AddAction(row, "Usar Steam padrão", SetupGlyph.Restore, (s, e) => UseStock());
            remove = AddAction(row, "Desinstalar", SetupGlyph.Trash, (s, e) => Uninstall());
            remove.Destructive = true;
            more = Place(actions, new ActionButton("Mais ações", (s, e) => OpenActions()) { EndGlyph = SetupGlyph.Chevron, AlignLeft = true }, 599, 55, 135, 29);
            feedback = Place(actions, Palette.Label("Pronto para verificar a instalação.", 9, false, Palette.Muted), 3, 53, 500, 31);
            progress = Place(actions, new ProgressBar { Style = ProgressBarStyle.Marquee, MarqueeAnimationSpeed = 24, Visible = false,
                AccessibleName = "Operação em andamento" }, 2, 86, 500, 4);
            Stretch(progress, actions, 2);
            row.SizeChanged += (s, e) =>
            {
                var compact = row.Width < 756;
                var available = Math.Max(1, row.Width - (compact ? 10 : 30));
                primary.Width = compact ? available / 2 : available * 28 / 100;
                update.Width = compact ? available - primary.Width : available * 26 / 100;
                stock.Width = compact ? primary.Width : available * 25 / 100;
                remove.Width = compact ? update.Width : available - primary.Width - update.Width - stock.Width;
                update.Margin = new Padding(0, 0, compact ? 0 : 10, 8);
                remove.Margin = new Padding(0, 0, 0, 8);
                row.Height = compact ? 111 : 55;
                actions.Height = row.Height + 36;
                more.Location = new Point(actions.Width - more.Width, row.Height);
                feedback.Top = row.Height - 1;
                feedback.Width = Math.Max(1, more.Left - 10);
                progress.Top = actions.Height - 4;
            };
            Stretch(row, actions, 0);

            var preferences = Card(48, true);
            notify = Place(preferences, Toggle("Notificar sobre atualizações ao iniciar o Windows", options.Notify,
                value => options.Notify = value), 15, 8, 410, 32);
            Stretch(notify, preferences, 43);
            var notice = Place(preferences, new GlyphView(SetupGlyph.Info) { ForeColor = Palette.Muted }, 490, 15, 18, 18);
            preferences.Resize += (s, e) => notice.Left = preferences.Width - 29;

            advanced = Card(200, true);
            expand = Place(advanced, new ActionButton("Opções avançadas", (s, e) => SetAdvanced(!advancedOpen)) {
                Glyph = SetupGlyph.Settings, EndGlyph = SetupGlyph.ChevronUp, AlignLeft = true,
                AccessibleDescription = "Recolher opções avançadas" }, 11, 7, 503, 35);
            Stretch(expand, advanced, 11);
            separator = Place(advanced, new Panel { BackColor = Palette.Border }, 15, 48, 500, 1);
            Stretch(separator, advanced, 15);
            advancedDetails = Place(advanced, new SetupTable { ColumnCount = 2, RowCount = 3, BackColor = Palette.Surface }, 15, 54, 515, 139);
            advancedDetails.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 50));
            advancedDetails.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 50));
            for (int i = 0; i < 3; i++) advancedDetails.RowStyles.Add(new RowStyle(SizeType.Percent, 100 / 3f));
            Stretch(advancedDetails, advanced, 14);
            AddToggle(0, 0, "Criar backup antes de aplicar", "Guarda o tema e a aparência atual.", options.Backup, value => options.Backup = value);
            AddToggle(1, 0, "Manter o tema atual", "Instala o Steam Next sem ativá-lo.", options.KeepCurrent, value => options.KeepCurrent = value);
            AddToggle(0, 1, "Atualizações automáticas", "Atualiza com a Steam fechada.", options.Automatic, value => options.Automatic = value, true);
            AddToggle(1, 1, "Abrir configurações após instalar", "Abre as opções do Millennium na Steam.", options.OpenSettings, value => options.OpenSettings = value);
            AddToggle(0, 2, "Modo seguro", "Preserva o tema e pausa a automação.", options.SafeMode, value => options.SafeMode = value);
            AddToggle(1, 2, "Logs detalhados locais", "Registra operações e falhas neste computador.", options.Detailed, value => options.Detailed = value);

            pathDelay = new Timer { Interval = 275 };
            pathDelay.Tick += (s, e) => { pathDelay.Stop(); RefreshState(); };
            detectedSteamPath = initialPath ?? SteamFolder.Discover();
            if (initialPath == null && !String.IsNullOrEmpty(detectedSteamPath))
                detectedSteamPath = Path.GetFullPath(detectedSteamPath);
            steamPath.Text = detectedSteamPath;
            steamPath.TextChanged += (s, e) => { pathDelay.Stop(); pathDelay.Start(); };
            page.Resize += (s, e) => ResizeCards();
            Shown += (s, e) =>
            {
                ResizeCards();
                RefreshState();
                if (primary.Enabled) primary.Focus();
                else browse.Focus();
                steamPath.DeselectAll();
                page.AutoScrollPosition = Point.Empty;
            };
            FormClosing += (s, e) => { if (busy) e.Cancel = true; };
        }


        protected override void Dispose(bool disposing)
        {
            if (disposing && pathDelay != null) pathDelay.Dispose();
            base.Dispose(disposing);
        }

        internal void SetAdvanced(bool visible)
        {
            advancedOpen = visible;
            separator.Visible = visible;
            advancedDetails.Visible = visible;
            advanced.Height = visible ? 200 : 48;
            expand.EndGlyph = visible ? SetupGlyph.ChevronUp : SetupGlyph.Chevron;
            expand.AccessibleDescription = visible ? "Recolher opções avançadas" : "Expandir opções avançadas";
            expand.Invalidate();
            ResizeCards();
            if (visible) page.ScrollControlIntoView(advanced);
        }

        private static void Center(Label label)
        {
            label.TextAlign = ContentAlignment.MiddleCenter;
        }

        private static Label Requirement(Control parent, SetupGlyph glyph, int y)
        {
            Place(parent, new GlyphView(glyph), 17, y + 1, 23, 23);
            return Place(parent, Palette.Label("", 10), 49, y, 256, 25);
        }

        private SurfaceCard Card(int height, bool gradient = false)
        {
            var card = new SurfaceCard { Size = new Size(540, height), Gradient = gradient, Margin = new Padding(0, 0, 0, 9) };
            page.Controls.Add(card);
            return card;
        }

        private void ResizeCards()
        {
            if (resizing) return;
            resizing = true;
            try
            {
                var scroll = -page.AutoScrollPosition.Y;
                page.SuspendLayout();
                page.AutoScroll = false;
                var width = Math.Max(190, page.ClientSize.Width - page.Padding.Horizontal - SystemInformation.VerticalScrollBarWidth - 2);
                var top = page.Padding.Top;
                foreach (Control card in page.Controls)
                {
                    if (!card.Visible) continue;
                    card.Width = width;
                    card.Location = new Point(page.Padding.Left, top);
                    top += card.Height + card.Margin.Bottom;
                }
                page.AutoScrollMinSize = new Size(0, top + page.Padding.Bottom);
                page.ResumeLayout();
                page.AutoScrollPosition = new Point(0, scroll);
            }
            finally { resizing = false; }
        }

        private static T Place<T>(Control parent, T control, int x, int y, int width, int height) where T : Control
        {
            control.SetBounds(x, y, width, height);
            parent.Controls.Add(control);
            return control;
        }

        private static void Stretch(Control control, Control parent, int right)
        {
            EventHandler fit = (s, e) => control.Width = Math.Max(1, parent.ClientSize.Width - control.Left - right);
            parent.Resize += fit;
            fit(null, EventArgs.Empty);
        }

        private static LinkLabel Link(string text, Action action)
        {
            var link = new LinkLabel { Text = text, AutoSize = true, LinkColor = Palette.Blue, ActiveLinkColor = Palette.Cyan,
                VisitedLinkColor = Palette.Blue, LinkBehavior = LinkBehavior.HoverUnderline, Anchor = AnchorStyles.Left,
                Margin = new Padding(12, 3, 4, 3) };
            link.LinkClicked += (s, e) => action();
            return link;
        }

        private static ActionButton AddAction(FlowLayoutPanel parent, string text, SetupGlyph glyph, EventHandler click, bool primary = false)
        {
            var button = new ActionButton(text, click, primary) { Glyph = glyph, Height = 47, Width = 135, Margin = new Padding(0, 0, 10, 8) };
            parent.Controls.Add(button);
            return button;
        }

        private void AddToggle(int x, int y, string text, string detail, bool value, Action<bool> change, bool confirm = false)
        {
            var button = (SwitchButton)Toggle(text, value, change, confirm);
            button.Square = true;
            button.Detail = detail;
            button.AccessibleDescription = detail;
            button.Dock = DockStyle.Fill;
            advancedDetails.Controls.Add(button, x, y);
        }

        private CheckBox Toggle(string text, bool value, Action<bool> change, bool confirm = false)
        {
            var check = new SwitchButton { Text = text, AccessibleName = text, Checked = value };
            check.CheckedChanged += (s, e) =>
            {
                if (changingPreference) return;
                if (confirm && check.Checked && !allowAutomatic())
                {
                    changingPreference = true;
                    check.Checked = false;
                    changingPreference = false;
                    return;
                }
                change(check.Checked);
                try { persist(options); }
                catch (Exception error)
                {
                    changingPreference = true;
                    check.Checked = !check.Checked;
                    change(check.Checked);
                    changingPreference = false;
                    ReportError("Salvar preferências", error);
                }
                SyncAdvanced();
            };
            return check;
        }

        private void SyncAdvanced()
        {
            foreach (Control control in advancedDetails.Controls)
            {
                var cell = advancedDetails.GetPositionFromControl(control);
                if (cell.Row == 1 || (cell.Row == 0 && cell.Column == 1))
                    control.Enabled = !options.SafeMode;
            }
        }

        private void Browse(object sender, EventArgs args)
        {
            using (var folder = new FolderBrowserDialog { Description = "Selecione a pasta que contém steam.exe.",
                ShowNewFolderButton = false, SelectedPath = Directory.Exists(steamPath.Text) ? steamPath.Text : "" })
                if (folder.ShowDialog(this) == DialogResult.OK)
                {
                    steamPath.Text = folder.SelectedPath;
                    RefreshState();
                }
        }

        private void RefreshState()
        {
            state = SetupState.Inspect(steamPath.Text);
            var ready = state.Readiness == SetupReadiness.Ready;
            var healthy = state.Health == ThemeHealth.Installed;
            var damaged = state.Health == ThemeHealth.Damaged;
            var managed = healthy || damaged;
            var available = ReleaseIsNewer(release);
            var localUpdate = managed && state.Installed < EmbeddedVersion;
            var bootstrap = !uninstallMode && MillenniumSetup.Needed(state);
            var needsFramework = state.Readiness == SetupReadiness.NoMillennium || state.Readiness == SetupReadiness.Incompatible;
            chips[0].Set(state.HasSteam ? "Steam detectada" : "Steam ausente", state.HasSteam ? Palette.Green : Palette.Amber);
            chips[1].Set(ready ? "Millennium " + state.Framework + " instalado" : state.HasMillennium ? "Verificar Millennium" : "Millennium ausente",
                ready ? Palette.Green : Palette.Amber);
            var installable = ready && state.Health == ThemeHealth.Absent;
            var themeSummary = available || localUpdate ? "Atualização disponível" : healthy ? "Steam Next instalado" :
                damaged ? "Steam Next requer reparo" : installable ? "Steam Next pronto para instalar" : "Steam Next a verificar";
            chips[2].Set(themeSummary, available || localUpdate ? Palette.Blue : healthy || installable ? Palette.Green : damaged ? Palette.Amber : Palette.Muted);
            var automaticPath = String.Equals(detectedSteamPath, steamPath.Text, StringComparison.OrdinalIgnoreCase);
            hint.Text = state.HasSteam ? (automaticPath ? "Detectada automaticamente" : "Pasta validada") : String.IsNullOrWhiteSpace(steamPath.Text)
                ? "Selecione a pasta da Steam" : "Pasta inválida ou inacessível";
            hint.ForeColor = state.HasSteam ? Palette.Muted : Palette.Amber;
            steamStatus.Text = state.HasSteam ? "Steam detectada" : "Steam não detectada";
            framework.Text = state.Framework != null ? "Millennium " + state.Framework + (ready ? " compatível" : " detectado") :
                state.HasMillennium ? "Versão do Millennium desconhecida" : "Millennium não instalado";
            theme.Text = healthy ? "Steam Next " + state.Installed + " · SHA-256 verificado" : themeSummary;
            var installationStatus = !ready ? (needsFramework ? "Millennium necessário" : "Verifique a pasta da Steam") :
                healthy ? (state.Active ? "Tema instalado e ativo" : "Tema pronto para ativar") : damaged ? "Reparo necessário" :
                state.Health == ThemeHealth.Unrecognized ? "Pasta do tema requer atenção" : "Pronto para instalar";
            heading.Text = installable ? "Millennium instalado" : installationStatus;
            railState.Text = installationStatus;
            railState.ForeColor = !ready || damaged || state.Health == ThemeHealth.Unrecognized ? Palette.Amber : Palette.Green;
            statebox.Accent = railState.ForeColor;
            statebox.Invalidate(true);
            detail.Text = bootstrap ? "Instale os dois com o assistente oficial." :
                installable ? "O Millennium está instalado. Você já pode instalar o tema do Steam Next." : state.Detail;
            detail.Height = needsFramework ? 32 : 57;
            official.Visible = needsFramework;
            official.Enabled = !busy;
            primary.Text = uninstallMode ? "Desinstalar" : bootstrap ? "Millennium + tema" : available || localUpdate ? (managed ? "Atualizar tema" : "Instalar versão nova") :
                damaged ? "Reparar tema" : healthy ? (state.Active ? "Reinstalar tema" : "Ativar Steam Next") : "Instalar tema";
            primary.AccessibleName = primary.Text;
            var canApply = state.Installed == null || state.Installed <= EmbeddedVersion || available ||
                (damaged && release != null && release.Version == state.Installed) || (healthy && !state.Active);
            primary.Enabled = !busy && (bootstrap || (ready && (uninstallMode ? managed : canApply && state.Health != ThemeHealth.Unrecognized)));
            update.Enabled = !busy && !uninstallMode;
            stock.Enabled = !busy && !uninstallMode && ready && state.Active;
            remove.Enabled = !busy && !uninstallMode && ready && managed;
            remove.Visible = !uninstallMode;
            more.Enabled = !busy;
            steamPath.Enabled = !busy;
            browse.Enabled = !busy;
            notify.Enabled = !busy;
            advanced.Enabled = !busy;
            SyncAdvanced();
            progress.Visible = busy;
        }

        private async void PrimaryAction()
        {
            RefreshState();
            if (!primary.Enabled) return;
            if (uninstallMode) { Uninstall(); return; }
            if (MillenniumSetup.Needed(state)) { await InstallBoth(); return; }
            if (release != null && (ReleaseIsNewer(release) ||
                (state.Health == ThemeHealth.Damaged && release.Version == state.Installed && release.Version > EmbeddedVersion)))
            {
                CheckUpdates(true);
                return;
            }
            if (state.Health == ThemeHealth.Installed && !state.Active && state.Installed >= EmbeddedVersion)
            {
                if (options.SafeMode) { SetFeedback("Desative o modo seguro para ativar o tema.", Palette.Amber); return; }
                await Change("Ativar Steam Next", folder => new Installation(folder).ActivateInstalled(),
                    "Tema ativado. Abra a Steam para ver o resultado.");
                return;
            }
            await ApplyEmbedded(state.Health == ThemeHealth.Damaged ? "Reparar tema" : primary.Text);
        }

        private async Task InstallBoth()
        {
            var root = state.Root;
            if (!Confirm("Instalar Millennium e Steam Next?",
                "Salve seu progresso e feche os jogos. O Setup pedirá para fechar a Steam e baixará o instalador oficial verificado do Millennium.\n\n" +
                "Confirme a mesma pasta no assistente, escolha Install e depois Finish para iniciar a Steam.\n\n" +
                root + "\n\nO Setup continuará com o tema após validar o Millennium. As opções avançadas serão respeitadas.")) return;
            SetBusy(true, "Preparando a instalação do Millennium…");
            try
            {
                if (!await CloseSteam(root)) return;
                SetFeedback("Baixando e verificando o Millennium. Conclua o assistente oficial.");
                if (!await Task.Run(() => MillenniumSetup.RunOfficial(root)))
                {
                    SetFeedback("Assistente encerrado. Confira a pasta antes de continuar.", Palette.Amber);
                    return;
                }
                SetFeedback("Aguardando a primeira inicialização do Millennium…");
                var result = await MillenniumSetup.WaitForInitialization(root);
                if (!MillenniumSetup.CanContinue(result))
                {
                    SetFeedback(result.Readiness == SetupReadiness.Ready ? "Confira a instalação do tema já existente." :
                        "Confira a pasta, abra a Steam e use Mais ações → Detectar novamente.", Palette.Amber);
                    return;
                }
            }
            catch (System.ComponentModel.Win32Exception error)
            {
                options.Log("Abrir assistente oficial", error);
                SetFeedback(error.NativeErrorCode == 1223 ? "Instalação cancelada." :
                    "O Windows não abriu o assistente. Consulte o Guia do Millennium.", Palette.Amber);
                return;
            }
            catch (Exception error) { ReportError("Instalar Millennium", error); return; }
            finally { SetBusy(false); }
            if (MillenniumSetup.CanContinue(state) && state.Root == root) await ApplyEmbedded("Instalar tema");
        }

        private Task ApplyEmbedded(string verb)
        {
            return Apply(verb, () => Task.Run(() =>
            {
                using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("SteamNext.Theme"))
                {
                    var package = ThemePackage.ReadZip(Data.Read(stream, Data.MaxArchive));
                    if (package.Version != EmbeddedVersion) throw new InvalidDataException("A versão do pacote incorporado é inválida.");
                    return package;
                }
            }), state.Health == ThemeHealth.Damaged);
        }

        private bool ReleaseIsNewer(PublishedRelease candidate)
        {
            return candidate != null && candidate.Version >= EmbeddedVersion && candidate.Version > (state.Installed ?? EmbeddedVersion);
        }

        private async void CheckUpdates(bool useCached)
        {
            if (busy) return;
            var latest = release;
            if (!useCached || latest == null)
            {
                SetBusy(true, "Consultando as versões estáveis no GitHub…");
                try { release = latest = await ReleaseClient.Latest(); }
                catch (Exception error) { ReportError("Verificar atualizações", error); return; }
                finally { SetBusy(false); }
            }
            var repairsPublished = state.Health == ThemeHealth.Damaged && latest.Version == state.Installed;
            if (!ReleaseIsNewer(latest) && !repairsPublished)
            {
                SetFeedback("A última versão estável disponível é " + latest.Version + ".", Palette.Green);
                return;
            }
            if (state.Folder == null || state.Health == ThemeHealth.Unrecognized)
            {
                SetFeedback("Versão " + latest.Version + " disponível. Valide a pasta da Steam para prosseguir.", Palette.Amber);
                return;
            }
            using (var modal = new TextModal("Steam Next " + latest.Version, "Notas da versão estável • GitHub Releases",
                String.IsNullOrWhiteSpace(latest.Notes) ? "Esta versão não tem notas descritivas." : latest.Notes,
                "Baixar e instalar", "Abrir no GitHub ↗", () => Open(Repository + "/releases/tag/v" + latest.Version)))
            {
                if (modal.ShowDialog(this) != DialogResult.OK) return;
            }
            await Apply("Atualizar Steam Next", () => ReleaseClient.Download(latest), state.Health == ThemeHealth.Damaged);
        }

        private async Task Apply(string verb, Func<Task<ThemePackage>> source, bool repair)
        {
            var folder = state.Folder;
            var activate = !options.KeepCurrent && !options.SafeMode && (state.Installed == null || state.Active);
            var backup = options.Backup;
            SetBusy(true, "Preparando o pacote e verificando SHA-256…");
            try
            {
                var package = await source();
                if (!await CloseSteam(folder.Root)) return;
                SetFeedback("Aplicando arquivos verificados…");
                await Task.Run(() => new Installation(folder).Install(package, activate, backup, repair));
                try
                {
                    Desktop.Register(folder, package.Version, options.Notify || options.Automatic);
                    options.Save();
                }
                catch (Exception error)
                {
                    options.Log("Registrar aplicativo no Windows", error);
                    SetFeedback("O tema foi instalado. O atalho e as opções do Windows não puderam ser registrados.", Palette.Amber);
                    return;
                }
                options.Log(verb);
                SetFeedback(activate ? "Steam Next " + package.Version + " ativo. Abra a Steam para continuar." :
                    "Steam Next " + package.Version + " instalado. A aparência atual foi preservada.", Palette.Green);
                if (options.OpenSettings && !options.SafeMode) OpenSettings(folder);
            }
            catch (Exception error) { ReportError(verb, error); }
            finally { SetBusy(false); }
        }


        private async Task<bool> CloseSteam(string root)
        {
            if (!Desktop.SteamRunning()) return true;
            if (!Confirm("Fechar a Steam?", "Feche os jogos abertos e salve seu progresso. O gerenciador solicitará o encerramento normal da Steam."))
            {
                SetFeedback("Operação cancelada. A Steam continua aberta.");
                return false;
            }
            SetFeedback("Aguardando o encerramento da Steam…");
            await Task.Run(() => Desktop.ShutdownSteam(Paths.Child(root, "steam.exe")));
            return true;
        }

        private async Task<bool> Change(string operation, Action<SteamFolder> perform, string success)
        {
            RefreshState();
            if (busy || state.Folder == null) return false;
            var folder = state.Folder;
            SetBusy(true, "Preparando alteração…");
            try
            {
                if (!await CloseSteam(folder.Root)) return false;
                await Task.Run(() => perform(folder));
                if (operation != "Desinstalar") options.Log(operation);
                SetFeedback(success, Palette.Green);
                return true;
            }
            catch (Exception error) { ReportError(operation, error); return false; }
            finally { SetBusy(false); }
        }

        private async void UseStock()
        {
            if (!Confirm("Usar a aparência padrão da Steam?", "Você pode voltar pelo botão Ativar Steam Next. O tema e seus backups ficam disponíveis.")) return;
            await Change("Restaurar aparência padrão", folder => new Installation(folder).UseStockAppearance(),
                "A Steam usará a aparência padrão na próxima abertura.");
        }

        private async void Uninstall()
        {
            var choice = MessageBox.Show(this,
                "O Steam Next será removido e a aparência padrão será restaurada.\n\nSim: manter backup e preferências do gerenciador.\nNão: apagar também backup e preferências.\nCancelar: voltar.",
                "Desinstalar Steam Next", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question, MessageBoxDefaultButton.Button3);
            if (choice == DialogResult.Cancel) return;
            var success = await Change("Desinstalar", folder =>
            {
                var install = new Installation(folder);
                install.Uninstall(true);
                if (choice == DialogResult.No) { install.ForgetCheckpoint(); SetupOptions.Forget(); }
                Desktop.Unregister();
            }, "Steam Next removido. A Steam voltará à aparência padrão.");
            if (success && uninstallMode) Close();
        }

        private void OpenActions()
        {
            var menu = new ContextMenuStrip { BackColor = Palette.Surface, ForeColor = Palette.Text, ShowImageMargin = false,
                Padding = new Padding(4), Renderer = new ToolStripProfessionalRenderer(new MenuColors()) };
            AddMenu(menu, "Abrir Steam", state.HasSteam, () => Open(Path.Combine(state.Root, "steam.exe")));
            AddMenu(menu, "Abrir pasta da Steam", state.HasSteam, () => Open(state.Root));
            AddMenu(menu, "Abrir pasta do Steam Next", state.Folder != null && Directory.Exists(state.Folder.Theme), () => Open(state.Folder.Theme));
            AddMenu(menu, "Abrir configurações do Millennium", state.Folder != null, () => OpenSettings(state.Folder));
            AddMenu(menu, "Reinstalar a versão incluída", state.Health == ThemeHealth.Installed && state.Installed <= EmbeddedVersion,
                async () => await ApplyEmbedded("Reinstalar tema"));
            AddMenu(menu, "Restaurar backup", state.Folder != null && state.Backup && state.Health != ThemeHealth.Unrecognized, Restore);
            AddMenu(menu, "Abrir logs", File.Exists(SetupOptions.LogPath), () => Open(SetupOptions.LogPath));
            menu.Items.Add(new ToolStripSeparator());
            AddMenu(menu, "GitHub Releases ↗", true, () => Open(Repository + "/releases"));
            AddMenu(menu, "Documentação ↗", true, () => Open(Repository + "#installation"));
            AddMenu(menu, "Baixar Millennium oficial ↗", true, () => Open(Desktop.MillenniumDownload));
            AddMenu(menu, "Detectar novamente", true, () =>
            {
                if (!state.HasSteam) steamPath.Text = SteamFolder.Discover();
                RefreshState();
                SetFeedback("Verificação da pasta concluída.");
            });
            menu.Closed += (s, e) => BeginInvoke((Action)(() => menu.Dispose()));
            menu.Show(more, new Point(0, more.Height));
        }

        private async void Restore()
        {
            if (!Confirm("Restaurar o backup?", "A versão e a aparência registradas no backup voltarão a ser aplicadas à Steam.")) return;
            await Change("Restaurar backup", folder =>
            {
                var install = new Installation(folder);
                install.Rollback();
                var restored = install.InstalledVersion();
                if (restored != null) Desktop.Register(folder, restored, options.Notify || options.Automatic);
            }, "Backup restaurado. Abra a Steam para revisar a aparência.");
        }

        private static void AddMenu(ContextMenuStrip menu, string text, bool enabled, Action action)
        {
            var item = new ToolStripMenuItem(text) { Enabled = enabled, ForeColor = enabled ? Palette.Text : Palette.Disabled,
                Padding = new Padding(8, 4, 8, 4) };
            item.Click += (s, e) => action();
            menu.Items.Add(item);
        }

        private void SetBusy(bool value, string message = null)
        {
            busy = value;
            if (message != null) SetFeedback(message);
            RefreshState();
        }

        private void SetFeedback(string value, Color? ink = null)
        {
            feedback.Text = value;
            feedback.ForeColor = ink ?? Palette.Muted;
        }

        private void ReportError(string action, Exception error)
        {
            options.Log(action, error);
            var message = error is UnauthorizedAccessException || error is System.Security.SecurityException ? "O Windows bloqueou o acesso necessário para a operação." :
                error is WebException ? "Não foi possível acessar o GitHub. Verifique a conexão e tente novamente." :
                error is InvalidDataException ? "A validação dos arquivos falhou. Revise as versões e a integridade do pacote." :
                error is IOException ? error.Message : "A operação não pôde ser concluída. Consulte os logs do gerenciador.";
            SetFeedback(message, Palette.Red);
            MessageBox.Show(this, message, action, MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }

        private bool Confirm(string title, string message)
        {
            return MessageBox.Show(this, message, title, MessageBoxButtons.YesNo, MessageBoxIcon.Question,
                MessageBoxDefaultButton.Button2) == DialogResult.Yes;
        }

        internal static TextModal CreateLicenseModal(Action openLink)
        {
            using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("SteamNext.License"))
                return new TextModal("MIT License", "Steam Next contributors • código aberto", Data.Text(Data.Read(stream, 16384)),
                    "OK", "Abrir licença ↗", openLink);
        }

        private void License()
        {
            using (var modal = CreateLicenseModal(() => Open(Repository + "/blob/main/LICENSE"))) modal.ShowDialog(this);
        }

        private void Open(string location)
        {
            try { Process.Start(new ProcessStartInfo(location) { UseShellExecute = true }); }
            catch (Exception error) { ReportError("Abrir destino", error); }
        }

        private void OpenSettings(SteamFolder folder)
        {
            try { Process.Start(new ProcessStartInfo(folder.Exe, "steam://millennium/settings") { UseShellExecute = true }); }
            catch (Exception error) { ReportError("Abrir configurações", error); }
        }

        private sealed class MenuColors : ProfessionalColorTable
        {
            public override Color ToolStripDropDownBackground { get { return Palette.Surface; } }
            public override Color MenuBorder { get { return Palette.Border; } }
            public override Color MenuItemBorder { get { return Palette.Border; } }
            public override Color MenuItemSelected { get { return Palette.Hover; } }
            public override Color SeparatorDark { get { return Palette.Border; } }
            public override Color SeparatorLight { get { return Palette.Surface; } }
        }
    }
}
