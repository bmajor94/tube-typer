import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 개발 배지가 화면 좌하단 사운드 버튼을 가린다.
  // 그 자리는 실제 유저가 쓰는 자리라, 개발 중에도 가려지면 안 된다.
  devIndicators: false,
};

export default nextConfig;
