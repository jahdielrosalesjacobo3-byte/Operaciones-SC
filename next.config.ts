import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  // Prisma query engine binaries must be explicitly traced for standalone output
  outputFileTracingIncludes: {
    '/**': [
      './node_modules/.prisma/client/**',
      './node_modules/@prisma/engines/**',
    ],
  },
};

export default nextConfig;
