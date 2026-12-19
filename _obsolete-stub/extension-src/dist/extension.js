const vscode = require('vscode');

/**
 * @param {vscode.ExtensionContext} context
 */
function activate(context) {
    console.log('Maximo Developer Configuration Tools extension is active.');

    let configureServer = vscode.commands.registerCommand('maximo.configureServer', async () => {
        const url = await vscode.window.showInputBox({
            prompt: 'Enter Maximo Manage / MAS Server URL',
            placeHolder: 'https://main.manage.masdomain.com/maximo'
        });
        if (url) {
            vscode.window.showInformationMessage(`Maximo Server configured: ${url}`);
        }
    });

    let downloadApp = vscode.commands.registerCommand('maximo.downloadApp', async () => {
        const appName = await vscode.window.showInputBox({
            prompt: 'Enter MAF Application Name',
            placeHolder: 'TECHMOBILE'
        });
        if (appName) {
            vscode.window.showInformationMessage(`Downloading application definition for ${appName}...`);
        }
    });

    let openPreview = vscode.commands.registerCommand('maximo.openPreview', () => {
        vscode.window.showInformationMessage('Starting Maximo Live Preview Server on http://localhost:3000...');
    });

    let diffServer = vscode.commands.registerCommand('maximo.diffServer', () => {
        vscode.window.showInformationMessage('Comparing local app.xml with remote server version...');
    });

    let publishDelta = vscode.commands.registerCommand('maximo.publishDelta', () => {
        vscode.window.showInformationMessage('Publishing application delta changes to MAS Manage...');
    });

    context.subscriptions.push(configureServer, downloadApp, openPreview, diffServer, publishDelta);
}

function deactivate() {}

module.exports = {
    activate,
    deactivate
};
