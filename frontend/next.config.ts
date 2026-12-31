/** @type {import('next').NextConfig} */
const nextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/process",
        destination: "http://localhost:8000/process", // Python 后端地址
      },
    ];
  },
};
module.exports = nextConfig;