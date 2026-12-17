// Permite que el workflow fije versionName y versionCode sin editar app.json.
module.exports = ({ config }) => {
  const version = process.env.APP_VERSION_NAME || config.version || '1.0.0';
  const parsedCode = Number(process.env.ANDROID_VERSION_CODE || config.android?.versionCode || 1);
  const versionCode = Number.isInteger(parsedCode) && parsedCode > 0 ? parsedCode : 1;
  return {
    ...config,
    version,
    android: { ...config.android, versionCode },
  };
};
