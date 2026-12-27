/*
    Pixie Hollow's Downloadable Client
    Copyright (C) 2026 Rocket<sunrise.games>

    This program is free software: you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation, either version 3 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License
    along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

/**
 * Modules and variables
 */
const { app, dialog, BrowserWindow, Menu, MenuItem, ipcMain, nativeTheme, globalShortcut, session } = require('electron')
const path = require('path')

const { autoUpdater } = require('electron-updater');

const DiscordRPC = require('discord-rpc');

const aboutMessage = `Pixie Hollow Client v${app.getVersion()}
Based off the Coastal Freeze client.`;

const startTimestamp = new Date();

const registerURL = 'https://pixie-hollow.sunrise.games/franchise/fairies/pixie-hollow/membership/registration.html';
const accountManagerURL = 'https://pixie-hollow.sunrise.games/fairies/pixie-hollow/membership/account-manager.html';

const buttons = [
    { label: 'Discord', url: 'https://discord.gg/3M5SwEybWW' }
]

/**
 * This switch case will return the correct DLL/so/plugin for the app
 */
let pluginName
switch (process.platform) {
    case 'win32':
        switch (process.arch) {
            case 'ia32':
            case 'x32':
                pluginName = 'flash/windows/32/pepflashplayer.dll'
                break
            case 'x64':
                pluginName = 'flash/windows/64/pepflashplayer.dll'
                break
        }
        break
    case 'linux':
        switch (process.arch) {
            case 'ia32':
            case 'x32':
                pluginName = 'flash/linux/32/libpepflashplayer.so'
                break
            case 'x64':
                pluginName = 'flash/linux/64/libpepflashplayer.so'
                break
        }

        app.commandLine.appendSwitch('no-sandbox');
        break
    case 'darwin':
        switch (process.arch) {
            case 'x64':
                pluginName = 'flash/mac/PepperFlashPlayer.plugin'
                break
            default:
                console.log(`You are attempting to run with unsupported architecture "${process.arch}".  You need to install an x64 version of Node to run.`);
                app.exit(1);
            }
        }
app.commandLine.appendSwitch('ppapi-flash-path', path.join(__dirname, pluginName));
app.commandLine.appendSwitch('disable-http-cache');


/**
 * Activates Discord Rich Presence
 * @returns {void}
 */
const DISCORD_CLIENT_ID = '592845025331642389';

const roomIdToName = {
    100: 'Cherryblossom Heights',
    101: 'Springtime Orchard',
    102: 'Dewdrop Vale',
    103: 'Neverberry Thicket',
    104: 'Treetop Bend',
    105: 'Troop Butterfly Hideout',
    106: 'Troop Otter Hideout',
    200: 'Acorn Summit',
    201: 'Cottonpuff Field',
    202: 'Maple Tree Hill',
    203: 'Pumpkin Patch',
    204: 'Troop Rabbit Hideout',
    205: 'Troop Turtle Hideout',
    300: 'Evergreen Overlook',
    301: 'Snowcap Glade',
    302: 'Chilly Falls',
    303: 'Ice Palace',
    304: 'Frosted Forest',
    400: 'Palm Tree Cove',
    401: 'Sunflower Gully',
    402: 'Neverfruit Grove',
    403: 'Mermaid Grotto',
    404: 'Troop Glowworm Hideout',
    500: 'Havendish Square',
    501: 'Fairy Tale Theater',
    502: 'The Ballroom',
    503: 'The Tearoom',
    504: "Lizzy's Home",
    505: 'Fairy Coliseum',
    800: "Fawn's Hideout",
    801: "Iridessa's Glade",
    802: "Rosetta's Garden",
    803: "Silvermist's Grotto",
    804: "Tinker's Nook",
    805: "Kit's Place",
    806: "Elixa's Hospital",
    807: 'Pixie Dust Mill',
    808: "Marina's Place",
    809: "Queen's Boutique",
    810: "Spike's Sweets",
    1200: 'Pixie Postings',
    1201: 'Pixie Postings',
    50001: 'Firefly Light-Up',
    50002: 'Bubble Bounce',
    50007: 'Water Web',
    50008: 'Harvest Hustle',
    50009: 'Petal Pick-Up',
    50010: 'Fairy Fireworks',
    50011: 'Snowflake Sweep',
    50014: 'Tinker Toss',
    50015: 'Snowy Lullaby',
    50043: 'Seed Sorter',
    50044: 'First Flight',
    50045: 'Butterfly Painter',
    50046: "Vidia's Daily Spin",
    50047: 'Pinecone Pop',
    50048: 'Sunbeam Bend',
    50049: 'Gem Juggle',
    100000: "Bobbin's Tailoring Games",
    100001: "Mendy's Tailoring Games",
    100002: "Dulcie's Kitchen",
    100003: "Copper's Tinkering Games",
    110000: "Bella's Baubles",
    110001: 'Garden Supply',
    110002: 'Summit Style',
    110003: "Gale's Outfitters",
    110004: "Cassie's Costume Shop",
    110005: "Coal's Clothiers",
    110006: "Gavin's Gear",
    110007: "Zephyr's Zoom Room",
    110008: 'Pixie Post Office',
    110009: "Queen's Boutique",
    110010: "Harmony's Sweet Shop",
    110011: "Spike's Sweet Shop",
    111000: "Harmony's Home Collection",
    111001: 'Treetop Housewares',
    111002: "Ember's Essentials",
    112000: "Daisy's Dyes",
    112001: "Prism's Paints",
    112002: "Colette's Colors",
    112003: "Sunny's Shades",
    113000: "Phoebe's Party Favors",
    114000: "Schelly's Hair Salon",
    115000: "Beck's Animal Nursery",
    116000: "Neville's New Homes",
    117000: "Prism's Pixie Spa"
};

const IMAGE_URL_BASE = 'https://pixie-hollow.sunrise.games/franchise/fairies/pixie-hollow/img/rich-presence/';

function getZoneImageUrl(zoneId) {
    const zoneName = roomIdToName[zoneId];
    if (!zoneName) return null;
    const slug = zoneName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return IMAGE_URL_BASE + slug + '.jpg';
}

let rpc;
let discordReady = false;
let currentZoneId = null;
let currentFairyName = '';
let lastPresenceKey = '';

function activateRPC() {
    DiscordRPC.register(DISCORD_CLIENT_ID);
    rpc = new DiscordRPC.Client({
        transport: 'ipc'
    });
    rpc.on('ready', () => {
        discordReady = true;
        lastPresenceKey = '';
        setDiscordPresence();
    });
    rpc.on('disconnected', () => {
        discordReady = false;
    });
    rpc.login({
        clientId: DISCORD_CLIENT_ID
    }).catch(console.error);
}

function loadPage(webPage) {
    mainWindow.loadURL(webPage);
    setDiscordPresence();
}

function buildDiscordActivity() {
    const zoneId = currentZoneId !== null ? Number(currentZoneId) : null;
    let zoneName = 'Exploring Pixie Hollow';

    if (zoneId !== null && !isNaN(zoneId)) {
        if (roomIdToName[zoneId]) {
            zoneName = roomIdToName[zoneId];
        } else if (zoneId >= 1000000000) {
            zoneName = "A Fairy's Home";
        } else if (zoneId >= 700 && zoneId <= 799) {
            zoneName = 'Home Preview';
        }
    }

    const fairyName = String(currentFairyName || '').trim();
    const largeImageKey = (zoneId !== null && getZoneImageUrl(zoneId)) || IMAGE_URL_BASE + 'pixie-hollow.jpg';
    const activity = {
        details: (fairyName || 'Exploring Pixie Hollow').slice(0, 128),
        startTimestamp,
        largeImageKey,
        largeImageText: 'Pixie Hollow',
        buttons
    };

    if (zoneId !== null || fairyName) {
        activity.state = zoneName.slice(0, 128);
    }

    return activity;
}

function setDiscordPresence() {
    if (!rpc || !discordReady) return;

    const activity = buildDiscordActivity();
    const presenceKey = [activity.details, activity.state || '', activity.largeImageKey, activity.largeImageText].join('\n');
    if (presenceKey === lastPresenceKey) return;

    lastPresenceKey = presenceKey;
    rpc.setActivity(activity).catch(console.error);
}

function setupZonePresence(zoneId, fairyName) {
    if (zoneId !== null && zoneId !== undefined && zoneId !== '') {
        currentZoneId = zoneId;
    }

    if (typeof fairyName === 'string') {
        currentFairyName = fairyName;
    }

    setDiscordPresence();
}

/**
 * creates the loading screen
 * @returns {void}
 */
let loadingScreen;
function createLoadingScreen() {
    /// create a browser mainWindow

    loadingScreen = new BrowserWindow({
        /// define width and height for the mainWindow
        width: 1280,
        height: 720,
        /// remove the mainWindow frame, so it will become a frameless mainWindow
        frame: false,
        /// and set the transparency, to remove any mainWindow background color
        transparent: true
    }
    );
    if (mainWindow) mainWindow.close()
    loadingScreen.setResizable(false);
    loadingScreen.loadURL(
        'file://' + __dirname + '/window/loading.html'
    );
    loadingScreen.on('closed', () => (loadingScreen = null));
    loadingScreen.webContents.on('did-finish-load', () => {
        createWindow();
        mainWindow.webContents.on('did-finish-load', () => {
            if (loadingScreen) loadingScreen.close()
            if (!rpc) activateRPC()
            mainWindow.show()
        })
    });
};

/**
 * Creates the Menu Bar
 * @returns {Menu}
 */
function createMenu() {
    fsmenu = new Menu();
    if (process.platform == 'darwin') {
        fsmenu.append(new MenuItem({
            label: 'Sunrise Games Client',
            submenu: [{
                label: 'About',
                click: () => {
                    dialog.showMessageBox({
                        type: 'info',
                        buttons: ['Ok'],
                        title: 'About Sunrise Games',
                        message: aboutMessage
                    });
                }
            },
            {
                label: 'Register',
                click: () => {
                    if (mainWindow) mainWindow.loadURL(registerURL);
                }
            },
            {
                label: 'Account Manager',
                click: () => {
                    if (mainWindow) mainWindow.loadURL(accountManagerURL);
                }
            },
            {
                label: 'Fullscreen (Toggle)',
                accelerator: 'CmdOrCtrl+F',
                click: () => {
                    BrowserWindow.getFocusedWindow().setResizable(true);
                    BrowserWindow.getFocusedWindow().setFullScreen(!BrowserWindow.getFocusedWindow().isFullScreen());
                }
            },
            {
                label: 'Mute Audio (Toggle)',
                accelerator: 'CmdOrCtrl+M',
                click: () => {
                    const win = BrowserWindow.getFocusedWindow();
                    if (!win) return;
                    const muted = !win.webContents.isAudioMuted();
                    win.webContents.setAudioMuted(muted);
                    win.webContents.send('muted', muted);
                }
            },
            {
                label: 'Zoom In',
                accelerator: 'CmdOrCtrl+Plus',
                click: () => {
                    const win = BrowserWindow.getFocusedWindow();
                    if (win) win.webContents.setZoomLevel(win.webContents.getZoomLevel() + 0.5);
                }
            },
            {
                label: 'Zoom Out',
                accelerator: 'CmdOrCtrl+-',
                click: () => {
                    const win = BrowserWindow.getFocusedWindow();
                    if (win) win.webContents.setZoomLevel(win.webContents.getZoomLevel() - 0.5);
                }
            },
            {
                label: 'Reset Zoom',
                accelerator: 'CmdOrCtrl+0',
                click: () => {
                    const win = BrowserWindow.getFocusedWindow();
                    if (win) win.webContents.setZoomLevel(0);
                }
            },
            {
                label: 'Reload Game',
                click: () => createLoadingScreen()
            }
            ]
        }));
    } else {
        fsmenu.append(new MenuItem({
            label: 'About',
            click: () => {
                dialog.showMessageBox({
                    type: 'info',
                    buttons: ['Ok'],
                    title: 'About Sunrise Games',
                    message: aboutMessage
                });
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Register',
            click: () => {
                if (mainWindow) mainWindow.loadURL(registerURL);
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Account Manager',
            click: () => {
                if (mainWindow) mainWindow.loadURL(accountManagerURL);
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Fullscreen (Toggle)',
            accelerator: 'CmdOrCtrl+F',
            click: () => {
                BrowserWindow.getFocusedWindow().setResizable(true);
                BrowserWindow.getFocusedWindow().setFullScreen(!BrowserWindow.getFocusedWindow().isFullScreen());
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Mute Audio (Toggle)',
            accelerator: 'CmdOrCtrl+M',
            click: () => {
                const win = BrowserWindow.getFocusedWindow();
                if (!win) return;
                const muted = !win.webContents.isAudioMuted();
                win.webContents.setAudioMuted(muted);
                win.webContents.send('muted', muted);
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Zoom In',
            accelerator: 'CmdOrCtrl+Plus',
            click: () => {
                const win = BrowserWindow.getFocusedWindow();
                if (win) win.webContents.setZoomLevel(win.webContents.getZoomLevel() + 0.5);
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Zoom Out',
            accelerator: 'CmdOrCtrl+-',
            click: () => {
                const win = BrowserWindow.getFocusedWindow();
                if (win) win.webContents.setZoomLevel(win.webContents.getZoomLevel() - 0.5);
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Reset Zoom',
            accelerator: 'CmdOrCtrl+0',
            click: () => {
                const win = BrowserWindow.getFocusedWindow();
                if (win) win.webContents.setZoomLevel(0);
            }
        }));
        fsmenu.append(new MenuItem({
            label: 'Reload Game',
            click: () => createLoadingScreen()
        }));
    }
    return fsmenu
}

/**
 * creates MainWindow
 * @returns {void}
 */
let mainWindow;
function createWindow() {
    // Create the browser mainWindow.
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        useContentSize: true,
        show: false,
        title: 'Sunrise Games',
        icon: __dirname + '/assets/icon.ico',
        webPreferences: {
            preload: path.join(__dirname, './preload.js'),
            plugins: true,
            nodeIntegration: false,
            webSecurity: false,
            contextIsolation: false
        }
    })
    registerKeys()
    Menu.setApplicationMenu(createMenu());
    mainWindow.webContents.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown' || !(input.control || input.meta)) return;
        if (input.key === '+' || input.key === '=' || input.code === 'NumpadAdd') {
            mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() + 0.5);
            event.preventDefault();
        } else if (input.key === '-' || input.key === '_' || input.code === 'NumpadSubtract') {
            mainWindow.webContents.setZoomLevel(mainWindow.webContents.getZoomLevel() - 0.5);
            event.preventDefault();
        } else if (input.key === '0' || input.code === 'Numpad0') {
            mainWindow.webContents.setZoomLevel(0);
            event.preventDefault();
        }
    });
    mainWindow.loadURL(app.isPackaged ? 'https://pixie-hollow.sunrise.games': 'http://localhost');
}

/**
 * Registers the Shortcuts
 * @returns {void}
 */
function registerKeys() {
    globalShortcut.register('CmdOrCtrl+Shift+I', () => {
        BrowserWindow.getFocusedWindow().webContents.openDevTools();
    })
}

/**
 * Auto Updater and Events!
 */

/**
* This event will fire if update is downloaded
* @returns {void}
*/

let updateAv = false;
autoUpdater.on('update-downloaded', () => {
    updateAv = true;
});

/**
 * This event will fire if electron is ready
 * @returns {void}
 */

app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
        callback(false);
    });
    session.defaultSession.setPermissionCheckHandler(() => false);
    createLoadingScreen()
    autoUpdater.checkForUpdatesAndNotify();
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createLoadingScreen()
    })
})

/**
 * This event will fire if the windows are all closed
 * @returns {void}
 */

app.on('window-all-closed', () => {
    if (updateAv) autoUpdater.quitAndInstall();
    app.quit();
});

/**
 * This event will fire whenever an update is available
 * @param {Object}
 * @returns {void}
 */

autoUpdater.on('update-available', (updateInfo) => {
    switch (process.platform) {
        case 'win32':
            dialog.showMessageBox({
                type: 'info',
                buttons: ['Ok'],
                title: 'Update Available',
                message: 'There is a new version available (v' + updateInfo.version + '). It will be installed when the app closes.'
            });
            break
        case 'darwin':
            dialog.showMessageBox({
                type: 'info',
                buttons: ['Ok'],
                title: 'Update Available',
                message: 'There is a new version available (v' + updateInfo.version + '). Please go install it manually from the website.'
            });
            break
        case 'linux':
            dialog.showMessageBox({
                type: 'info',
                buttons: ['Ok'],
                title: 'Update Available',
                message: 'There is a new version available (v' + updateInfo.version + '). Auto-update has not been tested on this OS, so if after relaunching app this appears again, please go install it manually.'
            });
            break
    }
});

/**
 * This Event will fire if 'load:data' was sent from the site
 * @param {event}
 * @param {String}
 * @param {String}
 * @returns {void}
 */

ipcMain.on('load:data', (event, mute, theme) => {
    muted = (mute === 'true');
    nativeTheme.themeSource = theme;
    mainWindow.webContents.audioMuted = muted;

    mainWindow.webContents.send('theme', nativeTheme.themeSource);
});

/**
 * End of Auto Updater part
 */

// Discord Rich Presence
ipcMain.on('setDiscordZone', function (event, zoneId, fairyName) {
    setupZonePresence(zoneId, fairyName);
});
