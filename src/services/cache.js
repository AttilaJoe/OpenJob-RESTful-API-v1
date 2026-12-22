const { createClient } = require('redis');

const TTL_SECONDS = 60 * 60;
let client;
let connectionPromise;

const getRedisUrl = () => {
  const configuredHost = process.env.REDIS_HOST;
  if (!configuredHost) return null;
  if (/^rediss?:\/\//i.test(configuredHost)) return configuredHost;

  const hostWithOptionalPort = configuredHost.includes(':')
    ? configuredHost
    : configuredHost + ':' + (process.env.REDIS_PORT || '6379');
  return 'redis://' + hostWithOptionalPort;
};

const getClient = async () => {
  const url = getRedisUrl();
  if (!url) return null;

  if (!client) {
    client = createClient({ url });
    client.on('error', (error) => console.error('Redis error:', error.message));
    connectionPromise = client.connect().catch((error) => {
      client = null;
      connectionPromise = null;
      throw error;
    });
  }

  await connectionPromise;
  return client;
};

exports.get = async (key) => {
  try {
    const redis = await getClient();
    if (!redis) return null;
    const value = await redis.get(key);
    return value === null ? null : JSON.parse(value);
  } catch (error) {
    console.error('Redis GET failed:', error.message);
    return null;
  }
};

exports.set = async (key, value) => {
  try {
    const redis = await getClient();
    if (!redis) return;
    await redis.set(key, JSON.stringify(value), { EX: TTL_SECONDS });
  } catch (error) {
    console.error('Redis SET failed:', error.message);
  }
};

exports.del = async (...keys) => {
  try {
    const redis = await getClient();
    if (!redis || !keys.length) return;
    await redis.del(keys);
  } catch (error) {
    console.error('Redis DEL failed:', error.message);
  }
};

exports.close = async () => {
  if (client?.isOpen) await client.quit();
  client = null;
  connectionPromise = null;
};
