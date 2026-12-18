import os
import sys
import zipfile
import json
import hashlib

def package_vsix():
    root_dir = os.path.dirname(os.path.abspath(__file__))
    src_dir = os.path.join(root_dir, 'extension-src')
    out_vsix_name = 'maf-local-dev-mode-1.0.0.vsix'
    out_vsix_path = os.path.join(root_dir, out_vsix_name)
    
    with open(os.path.join(src_dir, 'package.json'), 'r') as f:
        pkg = json.load(f)
        
    content_types_xml = """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="json" ContentType="application/json"/>
  <Default Extension="js" ContentType="application/javascript"/>
  <Default Extension="svg" ContentType="image/svg+xml"/>
  <Default Extension="md" ContentType="text/markdown"/>
  <Default Extension="vsixmanifest" ContentType="text/xml"/>
</Types>"""

    vsix_manifest_xml = f"""<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
  <Metadata>
    <Identity Language="en-US" Id="{pkg['name']}" Version="{pkg['version']}" Publisher="{pkg['publisher']}"/>
    <DisplayName>{pkg['displayName']}</DisplayName>
    <Description xml:space="preserve">{pkg['description']}</Description>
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
</PackageManifest>"""

    print(f"Building VSIX package: {out_vsix_name}")
    with zipfile.ZipFile(out_vsix_path, 'w', compression=zipfile.ZIP_DEFLATED) as zf:
        # 1. Root VSIX metadata
        zf.writestr('[Content_Types].xml', content_types_xml)
        zf.writestr('extension.vsixmanifest', vsix_manifest_xml)
        
        # 2. Extension package files
        files_to_pack = [
            ('package.json', 'extension/package.json'),
            ('README.md', 'extension/README.md'),
            ('LICENSE.md', 'extension/LICENSE.md'),
            ('dist/extension.js', 'extension/dist/extension.js'),
            ('resources/icon.svg', 'extension/resources/icon.svg'),
        ]
        
        for rel_src, arc_dest in files_to_pack:
            abs_src = os.path.join(src_dir, rel_src)
            zf.write(abs_src, arc_dest)
            print(f"  + Added {arc_dest}")

    file_size = os.path.getsize(out_vsix_path)
    with open(out_vsix_path, 'rb') as f:
        bytes_content = f.read()
        sha256 = hashlib.sha256(bytes_content).hexdigest()
        md5 = hashlib.md5(bytes_content).hexdigest()

    print("\n--- VSIX BUILD COMPLETE ---")
    print(f"Output File: {out_vsix_path}")
    print(f"File Size: {file_size} bytes")
    print(f"MD5: {md5}")
    print(f"SHA-256: {sha256}")

if __name__ == '__main__':
    package_vsix()
