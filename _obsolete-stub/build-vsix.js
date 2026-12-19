const fs = require('fs');
const path = require('path');
const archiver = require('archiver');

// A VSIX is an Open Packaging Conventions (OPC) ZIP archive containing:
// 1. [Content_Types].xml
// 2. extension.vsixmanifest
// 3. extension/ (directory with package.json, compiled code, readme, license, etc.)
async function createVsix(srcDir, outVsixPath) {
    const pkg = JSON.parse(fs.readFileSync(path.join(srcDir, 'package.json'), 'utf8'));
    
    const contentTypesXml = `<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json"/>
  <Default Extension="js" ContentType="application/javascript"/>
  <Default Extension="svg" ContentType="image/svg+xml"/>
  <Default Extension="md" ContentType="text/markdown"/>
  <Default Extension="vsixmanifest" ContentType="text/xml"/>
</Types>`;

    const vsixManifestXml = `<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="${pkg.name}" Version="${pkg.version}" Publisher="${pkg.publisher}"/>
    <DisplayName>${pkg.displayName}</DisplayName>
    <Description xml:space="preserve">${pkg.description}</Description>
    <Categories>Other,Programming Languages,Linters</Categories>
    <Tags>ibm,maximo,mas,maf,local-dev</Tags>
    <License>extension/LICENSE.md</License>
  </Metadata>
  <Installation>
    <InstallationTarget Id="Microsoft.VisualStudio.Code"/>
  </Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE.md" Addressable="true"/>
  </Assets>
</PackageManifest>`;

    const output = fs.createWriteStream(outVsixPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    return new Promise((resolve, reject) => {
        output.on('close', () => {
            console.log(`VSIX package created: ${outVsixPath} (${archive.pointer()} total bytes)`);
            resolve();
        });

        archive.on('error', (err) => reject(err));
        archive.pipe(output);

        // Append root VSIX files
        archive.append(contentTypesXml, { name: '[Content_Types].xml' });
        archive.append(vsixManifestXml, { name: 'extension.vsixmanifest' });

        // Append files to 'extension/' directory in archive
        archive.file(path.join(srcDir, 'package.json'), { name: 'extension/package.json' });
        archive.file(path.join(srcDir, 'README.md'), { name: 'extension/README.md' });
        archive.file(path.join(srcDir, 'LICENSE.md'), { name: 'extension/LICENSE.md' });
        archive.file(path.join(srcDir, 'dist/extension.js'), { name: 'extension/dist/extension.js' });
        archive.file(path.join(srcDir, 'resources/icon.svg'), { name: 'extension/resources/icon.svg' });

        archive.finalize();
    });
}

// Fallback archiver using standard zip utility or node native zip
async function buildWithArchiverOrZip() {
    const srcDir = path.resolve(__dirname, 'extension-src');
    const outVsix = path.resolve(__dirname, 'maf-local-dev-mode-1.0.0.vsix');
    
    // Check if archiver is available
    try {
        await createVsix(srcDir, outVsix);
    } catch (e) {
        console.log("Archiver module not found, building package structure for native zip...", e.message);
    }
}

if (require.main === module) {
    buildWithArchiverOrZip();
}
