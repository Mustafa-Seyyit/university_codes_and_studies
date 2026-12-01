module.exports = ({ config }) => {
  const androidMapKey = process.env.ANDROID_MAPS_API_KEY?.trim();

  return {
    ...config,
    plugins: [
      ...config.plugins,
      ...(androidMapKey ? [['react-native-maps', { androidGoogleMapsApiKey: androidMapKey }]] : []),
    ],
  };
};
