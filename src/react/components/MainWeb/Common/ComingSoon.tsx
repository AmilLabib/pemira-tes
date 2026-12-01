import React from "react";
import AnimatedContent from "./AnimatedContent";

interface Props {
  title: string;
  description?: string;
}

// Placeholder sementara untuk halaman yang source-nya hilang (versi Des 2025).
const ComingSoon: React.FC<Props> = ({ title, description }) => {
  return (
    <div className="mx-auto mt-12 min-h-screen w-full bg-[url('/src/react/assets/MainWeb/bg1.webp')] bg-cover bg-top bg-no-repeat px-4 py-16">
      <AnimatedContent distance={150} direction="vertical" duration={1} delay={0.2}>
        <div className="mx-auto w-[90vw] lg:w-1/2">
          <div className="font-league rounded-xl bg-white py-3 text-center text-2xl font-bold text-[#002a45] shadow">
            {title}
          </div>
          <div className="font-poppins mt-6 rounded-xl bg-white p-8 text-center text-[#002a45] shadow">
            <p className="text-lg font-semibold">Segera hadir</p>
            <p className="mt-2 text-sm text-gray-600">
              {description ?? "Konten halaman ini sedang disiapkan."}
            </p>
          </div>
        </div>
      </AnimatedContent>
    </div>
  );
};

export default ComingSoon;
