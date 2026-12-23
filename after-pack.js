// Gives the Windows .exe its icon and name without needing Wine.
const fs = require('fs'), path = require('path');
exports.default = async (ctx) => {
  if (ctx.electronPlatformName !== 'win32') return;
  const { NtExecutable, NtExecutableResource, Data, Resource } = await import('resedit').then((m) => ({ ...m, ...(m.default || {}) }));
  const file = path.join(ctx.appOutDir, ctx.packager.appInfo.productFilename + '.exe');
  const exe = NtExecutable.from(fs.readFileSync(file)), res = NtExecutableResource.from(exe);
  const icon = Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'build', 'icon.ico')));
  for (const g of Resource.IconGroupEntry.fromEntries(res.entries)) Resource.IconGroupEntry.replaceIconsForResource(res.entries, g.id, g.lang, icon.icons.map((i) => i.data));
  const v = Resource.VersionInfo.fromEntries(res.entries)[0];
  if (v) { for (const l of v.getAllLanguagesForStringValues()) v.setStringValues(l, { ProductName: 'Sakartvelos Gzebze', FileDescription: 'Sakartvelos Gzebze', CompanyName: 'Sakartvelos Gzebze', LegalCopyright: '', OriginalFilename: '', InternalName: 'game' }); v.outputToResourceEntries(res.entries); }
  res.outputResource(exe); fs.writeFileSync(file, Buffer.from(exe.generate()));
};
