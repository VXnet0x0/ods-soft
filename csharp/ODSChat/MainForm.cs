using System;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.Linq;

namespace ODSChat
{
    public class MainForm : Form
    {
        private ListView lvServers;
        private ListView lvChannels;
        private ListBox lbMessages;
        private TextBox txtMessage;
        private Button btnSend;
        private Button btnCreateServer;
        private Button btnCreateChannel;
        private Button btnLogout;
        private Button btnSettings;
        private Panel panelSidebar;
        private Panel panelChannels;
        private Panel panelChat;
        private Label lblUserInfo;
        private Label lblServerName;
        private ToolStrip toolStrip;
        
        private List<Dictionary<string, object>> servers = new List<Dictionary<string, object>>();
        private List<Dictionary<string, object>> channels = new List<Dictionary<string, object>>();
        private List<Dictionary<string, object>> messages = new List<Dictionary<string, object>>();
        
        private string currentServerId = "default";
        private string currentChannelId = "general";
        private System.Threading.Timer messagePoller;
        
        public MainForm()
        {
            InitializeComponent();
            LoadServers();
            
            // Start message polling
            messagePoller = new System.Threading.Timer(async _ => await PollMessages(), null, 0, 3000);
        }
        
        private void InitializeComponent()
        {
            this.Text = "ODS Chat - " + Program.CurrentUsername;
            this.Size = new Size(1200, 800);
            this.StartPosition = FormStartPosition.CenterScreen;
            this.BackColor = Color.FromArgb(30, 30, 46);
            this.FormClosing += MainForm_FormClosing;
            
            // Menu Strip
            var menuStrip = new MenuStrip
            {
                BackColor = Color.FromArgb(24, 25, 28)
            };
            
            var fileMenu = new ToolStripMenuItem("Plik");
            fileMenu.DropDownItems.Add("Wyloguj", null, (s, e) => Logout());
            fileMenu.DropDownItems.Add("Zakończ", null, (s, e) => this.Close());
            
            var serverMenu = new ToolStripMenuItem("Serwer");
            serverMenu.DropDownItems.Add("Utwórz serwer", null, (s, e) => CreateServerDialog());
            serverMenu.DropDownItems.Add("Dołącz do serwera", null, (s, e) => JoinServerDialog());
            
            var helpMenu = new ToolStripMenuItem("Pomoc");
            helpMenu.DropDownItems.Add("O programie", null, (s, e) => ShowAbout());
            
            menuStrip.Items.Add(fileMenu);
            menuStrip.Items.Add(serverMenu);
            menuStrip.Items.Add(helpMenu);
            menuStrip.Items.Add(new ToolStripSeparator());
            
        
            
            // Servers Panel (Left sidebar)
            panelSidebar = new Panel
            {
                Dock = DockStyle.Left,
                Width = 200,
                BackColor = Color.FromArgb(24, 25, 28)
            };
            
            var lblServers = new Label
            {
                Text = "SERWERY",
                ForeColor = Color.FromArgb(116, 125, 140),
                Font = new Font("Segoe UI", 9, FontStyle.Bold),
                Location = new Point(10, 10),
                Size = new Size(180, 20)
            };
            
            lvServers = new ListView
            {
                Location = new Point(5, 35),
                Size = new Size(190, 300),
                BackColor = Color.FromArgb(24, 25, 28),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.None,
                View = View.List,
                FullRowSelect = true
            };
            lvServers.SelectedIndexChanged += LvServers_SelectedIndexChanged;
            
            btnCreateServer = new Button
            {
                Text = "+ Utwórz serwer",
                Location = new Point(5, 340),
                Size = new Size(190, 30),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(46, 51, 73),
                ForeColor = Color.FromArgb(205, 214, 244),
                Cursor = Cursors.Hand
            };
            btnCreateServer.FlatAppearance.BorderSize = 0;
            btnCreateServer.Click += (s, e) => CreateServerDialog();
            
            panelSidebar.Controls.Add(lblServers);
            panelSidebar.Controls.Add(lvServers);
            panelSidebar.Controls.Add(btnCreateServer);
            
            // Channels Panel
            panelChannels = new Panel
            {
                Dock = DockStyle.Left,
                Width = 200,
                BackColor = Color.FromArgb(32, 32, 48)
            };
            
            lblServerName = new Label
            {
                Text = "Główny Serwer",
                ForeColor = Color.FromArgb(205, 214, 244),
                Font = new Font("Segoe UI", 14, FontStyle.Bold),
                Location = new Point(10, 10),
                Size = new Size(180, 25)
            };
            
            var lblChannels = new Label
            {
                Text = "KANAŁY TEKSTOWE",
                ForeColor = Color.FromArgb(116, 125, 140),
                Font = new Font("Segoe UI", 9, FontStyle.Bold),
                Location = new Point(10, 45),
                Size = new Size(180, 20)
            };
            
            lvChannels = new ListView
            {
                Location = new Point(5, 70),
                Size = new Size(190, 500),
                BackColor = Color.FromArgb(32, 32, 48),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.None,
                View = View.List,
                FullRowSelect = true
            };
            lvChannels.SelectedIndexChanged += LvChannels_SelectedIndexChanged;
            
            btnCreateChannel = new Button
            {
                Text = "+ Utwórz kanał",
                Location = new Point(5, 575),
                Size = new Size(190, 30),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(46, 51, 73),
                ForeColor = Color.FromArgb(205, 214, 244),
                Cursor = Cursors.Hand
            };
            btnCreateChannel.FlatAppearance.BorderSize = 0;
            btnCreateChannel.Click += (s, e) => CreateChannelDialog();
            
            panelChannels.Controls.Add(lblServerName);
            panelChannels.Controls.Add(lblChannels);
            panelChannels.Controls.Add(lvChannels);
            panelChannels.Controls.Add(btnCreateChannel);
            
            // Chat Panel
            panelChat = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(44, 44, 68)
            };
            
            lbMessages = new ListBox
            {
                Dock = DockStyle.Fill,
                BackColor = Color.FromArgb(44, 44, 68),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.None,
                Font = new Font("Segoe UI", 12),
                DrawMode = DrawMode.OwnerDrawFixed,
                ItemHeight = 30
            };
            lbMessages.DrawItem += LbMessages_DrawItem;
            
            var inputPanel = new Panel
            {
                Dock = DockStyle.Bottom,
                Height = 60,
                BackColor = Color.FromArgb(44, 44, 68)
            };
            
            txtMessage = new TextBox
            {
                Location = new Point(10, 15),
                Size = new Size(panelChat.Width - 100, 30),
                Font = new Font("Segoe UI", 12),
                BackColor = Color.FromArgb(50, 50, 75),
                ForeColor = Color.FromArgb(205, 214, 244),
                BorderStyle = BorderStyle.FixedSingle
            };
            txtMessage.KeyPress += TxtMessage_KeyPress;
            
            btnSend = new Button
            {
                Text = "Wyślij",
                Location = new Point(panelChat.Width - 85, 13),
                Size = new Size(75, 32),
                FlatStyle = FlatStyle.Flat,
                BackColor = Color.FromArgb(88, 101, 242),
                ForeColor = Color.White,
                Cursor = Cursors.Hand
            };
            btnSend.FlatAppearance.BorderSize = 0;
            btnSend.Click += BtnSend_Click;
            
            inputPanel.Controls.Add(txtMessage);
            inputPanel.Controls.Add(btnSend);
            
            panelChat.Controls.Add(lbMessages);
            panelChat.Controls.Add(inputPanel);
            
            // Add controls
            this.MainMenuStrip = menuStrip;
            this.Controls.Add(panelChat);
            this.Controls.Add(panelChannels);
            this.Controls.Add(panelSidebar);
            this.Controls.Add(menuStrip);
        }
        
        private async void LoadServers()
        {
            try
            {
                servers = await Program.GetServers();
                
                lvServers.Items.Clear();
                foreach (var server in servers)
                {
                    var item = new ListViewItem(server["name"].ToString());
                    item.Tag = server["id"];
                    lvServers.Items.Add(item);
                }
                
                if (servers.Count > 0)
                {
                    lvServers.Items[0].Selected = true;
                }
            }
            catch (Exception ex)
            {
                Program.Log("LoadServers error: " + ex.Message);
            }
        }
        
        private void LvServers_SelectedIndexChanged(object sender, EventArgs e)
        {
            if (lvServers.SelectedItems.Count > 0)
            {
                var serverId = lvServers.SelectedItems[0].Tag.ToString();
                currentServerId = serverId;
                lblServerName.Text = lvServers.SelectedItems[0].Text;
                LoadChannels();
            }
        }
        
        private async void LoadChannels()
        {
            try
            {
                // For now, use default channels
                channels = new List<Dictionary<string, object>>
                {
                    new Dictionary<string, object> { { "id", "general" }, { "name", "general" } },
                    new Dictionary<string, object> { { "id", "off-topic" }, { "name", "off-topic" } }
                };
                
                lvChannels.Items.Clear();
                foreach (var channel in channels)
                {
                    var item = new ListViewItem("# " + channel["name"].ToString());
                    item.Tag = channel["id"];
                    lvChannels.Items.Add(item);
                }
                
                if (channels.Count > 0)
                {
                    lvChannels.Items[0].Selected = true;
                }
            }
            catch (Exception ex)
            {
                Program.Log("LoadChannels error: " + ex.Message);
            }
        }
        
        private void LvChannels_SelectedIndexChanged(object sender, EventArgs e)
        {
            if (lvChannels.SelectedItems.Count > 0)
            {
                currentChannelId = lvChannels.SelectedItems[0].Tag.ToString();
                LoadMessages();
            }
        }
        
        private async void LoadMessages()
        {
            try
            {
                messages = await Program.GetMessages(currentServerId, currentChannelId);
                lbMessages.Items.Clear();
                
                foreach (var msg in messages)
                {
                    var sender = msg["sender"].ToString();
                    var text = msg["text"].ToString();
                    var time = DateTime.Parse(msg["createdAt"].ToString()).ToString("HH:mm");
                    
                    lbMessages.Items.Add($"[{time}] {sender}: {text}");
                }
                
                if (lbMessages.Items.Count > 0)
                {
                    lbMessages.TopIndex = lbMessages.Items.Count - 1;
                }
            }
            catch (Exception ex)
            {
                Program.Log("LoadMessages error: " + ex.Message);
            }
        }
        
        private async Task PollMessages()
        {
            if (this.IsDisposed) return;
            
            try
            {
                var newMessages = await Program.GetMessages(currentServerId, currentChannelId);
                
                if (newMessages.Count > messages.Count)
                {
                    var newMsgs = newMessages.Skip(messages.Count).ToList();
                    messages = newMessages;
                    
                    this.Invoke(new Action(() =>
                    {
                        foreach (var msg in newMsgs)
                        {
                            var sender = msg["sender"].ToString();
                            var text = msg["text"].ToString();
                            var time = DateTime.Parse(msg["createdAt"].ToString()).ToString("HH:mm");
                            
                            lbMessages.Items.Add($"[{time}] {sender}: {text}");
                        }
                        
                        if (lbMessages.Items.Count > 0)
                        {
                            lbMessages.TopIndex = lbMessages.Items.Count - 1;
                        }
                    }));
                }
            }
            catch (Exception ex)
            {
                // Silent fail for polling
            }
        }
        
        private async void BtnSend_Click(object sender, EventArgs e)
        {
            await SendMessage();
        }
        
        private void TxtMessage_KeyPress(object sender, KeyPressEventArgs e)
        {
            if (e.KeyChar == (char)13)
            {
                SendMessage().Wait();
            }
        }
        
        private async Task SendMessage()
        {
            var text = txtMessage.Text.Trim();
            if (string.IsNullOrEmpty(text)) return;
            
            try
            {
                await Program.SendMessage(currentServerId, currentChannelId, text);
                txtMessage.Clear();
                await PollMessages();
            }
            catch (Exception ex)
            {
                MessageBox.Show("Błąd wysyłania wiadomości: " + ex.Message, "Błąd", 
                    MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
        
        private void LbMessages_DrawItem(object sender, DrawItemEventArgs e)
        {
            if (e.Index < 0) return;
            
            e.DrawBackground();
            
            var text = lbMessages.Items[e.Index].ToString();
            using (var brush = new SolidBrush(e.ForeColor))
            {
                e.Graphics.DrawString(text, e.Font, brush, e.Bounds);
            }
            
            e.DrawFocusRectangle();
        }
        
        private void CreateServerDialog()
        {
            var input = new Form
            {
                Width = 400,
                Height = 200,
                FormBorderStyle = FormBorderStyle.FixedDialog,
                Text = "Utwórz serwer",
                StartPosition = FormStartPosition.CenterParent,
                BackColor = Color.FromArgb(30, 30, 46)
            };
            
            var lbl = new Label { Left = 20, Top = 20, Text = "Nazwa serwera:", ForeColor = Color.FromArgb(205, 214, 244) };
            var txt = new TextBox { Left = 20, Top = 45, Width = 350, BackColor = Color.FromArgb(40, 40, 64), ForeColor = Color.FromArgb(205, 214, 244) };
            var btn = new Button { Text = "Utwórz", Left = 280, Width = 90, Top = 80, BackColor = Color.FromArgb(88, 101, 242), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            var btnCancel = new Button { Text = "Anuluj", Left = 180, Width = 90, Top = 80, BackColor = Color.FromArgb(46, 51, 73), ForeColor = Color.FromArgb(205, 214, 244), FlatStyle = FlatStyle.Flat };
            
            btn.Click += async (s, e) =>
            {
                if (!string.IsNullOrWhiteSpace(txt.Text))
                {
                    try
                    {
                        await Program.CreateServer(txt.Text);
                        LoadServers();
                        input.Close();
                    }
                    catch (Exception ex)
                    {
                        MessageBox.Show("Błąd: " + ex.Message);
                    }
                }
            };
            
            btnCancel.Click += (s, e) => input.Close();
            
            input.Controls.Add(lbl);
            input.Controls.Add(txt);
            input.Controls.Add(btn);
            input.Controls.Add(btnCancel);
            
            input.ShowDialog();
        }
        
        private void CreateChannelDialog()
        {
            var input = new Form
            {
                Width = 400,
                Height = 200,
                FormBorderStyle = FormBorderStyle.FixedDialog,
                Text = "Utwórz kanał",
                StartPosition = FormStartPosition.CenterParent,
                BackColor = Color.FromArgb(30, 30, 46)
            };
            
            var lbl = new Label { Left = 20, Top = 20, Text = "Nazwa kanału:", ForeColor = Color.FromArgb(205, 214, 244) };
            var txt = new TextBox { Left = 20, Top = 45, Width = 350, BackColor = Color.FromArgb(40, 40, 64), ForeColor = Color.FromArgb(205, 214, 244) };
            var btn = new Button { Text = "Utwórz", Left = 280, Width = 90, Top = 80, BackColor = Color.FromArgb(88, 101, 242), ForeColor = Color.White, FlatStyle = FlatStyle.Flat };
            var btnCancel = new Button { Text = "Anuluj", Left = 180, Width = 90, Top = 80, BackColor = Color.FromArgb(46, 51, 73), ForeColor = Color.FromArgb(205, 214, 244), FlatStyle = FlatStyle.Flat };
            
            btn.Click += (s, e) =>
            {
                // Channel creation would require API call
                input.Close();
            };
            
            btnCancel.Click += (s, e) => input.Close();
            
            input.Controls.Add(lbl);
            input.Controls.Add(txt);
            input.Controls.Add(btn);
            input.Controls.Add(btnCancel);
            
            input.ShowDialog();
        }
        
        private void JoinServerDialog()
        {
            MessageBox.Show("Funkcja dołączenia do serwera będzie dostępna wkrótce!", "Informacja", 
                MessageBoxButtons.OK, MessageBoxIcon.Information);
        }
        
        private void ShowAbout()
        {
            MessageBox.Show(
                "ODS Chat v2.0\n\n" +
                "Stworzone przez Karol Kopec\n" +
                "6 es sp11 Bialystok\n\n" +
                "© 2024 Wszelkie prawa zastrzeżone",
                "O programie",
                MessageBoxButtons.OK,
                MessageBoxIcon.Information);
        }
        
        private void Logout()
        {
            Program.Logout();
            messagePoller?.Dispose();
            this.Hide();
            var loginForm = new LoginForm();
            loginForm.ShowDialog();
            this.Close();
        }
        
        private void MainForm_FormClosing(object sender, FormClosingEventArgs e)
        {
            messagePoller?.Dispose();
        }
    }
}
