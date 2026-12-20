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
let rpc;
function activateRPC() {
    DiscordRPC.register('830823841516879892');
    rpc = new DiscordRPC.Client({
        transport: 'ipc'
    });
    rpc.on('ready', () => {
        setDiscordPresence();
    });
    rpc.login({
        clientId: '592845025331642389'
    }).catch(console.error);
}

function loadPage(webPage) {
    mainWindow.loadURL(webPage);
    setDiscordPresence();
}

function setDiscordPresence() {
    rpc.setActivity({
        details: 'Pixie Hollow',
        state: 'Exploring Pixie Hollow', // 'Logging in...',
        startTimestamp,
        largeImageKey: 'pixie-hollow',
        buttons: buttons
    }).catch(console.error);
}

function setupZonePresence(zoneId, fairyName) {
    var roomIdToName = {
    }

    var roomIdToImage = {
    }

    rpc.setActivity({
        details: fairyName,
        state: roomIdToName[zoneId] || 'Exploring Pixie Hollow',
        startTimestamp,
        largeImageKey: roomIdToImage[zoneId] || 'pixie-hollow',
        largeImageText: 'Pixie Hollow',
        buttons: buttons
    }).catch(console.error);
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
ipcMain.on('setDiscordZone', function (event, zoneId, penguinName) {
    setupZonePresence(zoneId, penguinName);
});
