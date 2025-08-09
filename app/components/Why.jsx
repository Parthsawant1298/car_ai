"use client";
import MouseSpotlightImage from "./MouseSpotlightImage";

export default function WhyChooseUs() {
  return (
    <div className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 bg-white min-h-screen">
      {/* Header Section */}
      <div className="text-center mb-12 sm:mb-14 md:mb-16">
        <div className="inline-block mb-4"></div>
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-gray-900 mb-3 sm:mb-4 leading-tight">
          Why Choose Smart Drive AI?
        </h2>
        <p className="text-sm sm:text-base md:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed px-4 sm:px-0">
          Experience the future of road safety with our AI-powered driving assistant
          that revolutionizes how drivers stay alert, safe, and protected on the road.
        </p>
      </div>

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto">
        {/* Main Grid Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 h-auto lg:h-[500px] xl:h-[600px] 2xl:h-[700px]">
          {/* Left Column */}
          <div className="lg:col-span-2 flex flex-col gap-4 sm:gap-6 md:gap-8">
            {/* Top Left Rectangle */}
            <div className="flex-1 min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0 rounded-lg overflow-hidden shadow-lg">
              <MouseSpotlightImage
                primaryImage="/content-1.gif"
                backgroundImage="/content-1.gif"
                alt="Real-time Drowsiness Detection"
                title="Eye Tracking AI"
                subtitle="99.2% detection accuracy"
                width={800}
                height={400}
                spotlightRadius={200}
                className="w-full h-full min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0"
                splashType="organic"
                titleClassName="text-blue-600 text-xl sm:text-2xl font-bold mb-2 drop-shadow-lg"
                subtitleClassName="text-gray-700 text-sm sm:text-base"
                overlayClassName="bg-gradient-to-br from-blue-50/20 to-purple-50/20"
              />
            </div>

            {/* Bottom Row with 2 rectangles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 md:gap-8 flex-1">
              {/* Bottom Left Rectangle */}
              <div className="min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0 rounded-lg overflow-hidden shadow-lg">
                <MouseSpotlightImage
                  primaryImage="/content-2.gif"
                  backgroundImage="/content-2.gif"
                  alt="AI Autopilot Assistance"
                  title="Smart Autopilot"
                  subtitle="Intelligent lane assistance"
                  width={400}
                  height={300}
                  spotlightRadius={150}
                  className="w-full h-full min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0"
                  splashType="splash"
                  titleClassName="text-green-600 text-lg sm:text-xl font-bold mb-2 drop-shadow-lg"
                  subtitleClassName="text-gray-700 text-sm"
                  overlayClassName="bg-gradient-to-br from-green-50/20 to-blue-50/20"
                />
              </div>

              {/* Bottom Right Rectangle */}
              <div className="min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0 rounded-lg overflow-hidden shadow-lg">
                <MouseSpotlightImage
                  primaryImage="/content-3.gif"
                  backgroundImage="/content-3.gif"
                  alt="Voice Alert System"
                  title="Voice Alerts"
                  subtitle="Instant safety warnings"
                  width={400}
                  height={300}
                  spotlightRadius={140}
                  className="w-full h-full min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0"
                  splashType="algae"
                  titleClassName="text-purple-600 text-lg sm:text-xl font-bold mb-2 drop-shadow-lg"
                  subtitleClassName="text-gray-700 text-sm"
                  overlayClassName="bg-gradient-to-br from-purple-50/20 to-pink-50/20"
                />
              </div>
            </div>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-1 min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0 rounded-lg overflow-hidden shadow-lg">
            <MouseSpotlightImage
              primaryImage="/content-4.gif"
              backgroundImage="/content-4.gif"
              alt="Real-time Safety Analytics"
              title="Safety Analytics"
              subtitle="Advanced insights & reports"
              width={400}
              height={600}
              spotlightRadius={180}
              className="w-full h-full min-h-[200px] sm:min-h-[250px] md:min-h-[300px] lg:min-h-0"
              splashType="organic"
              titleClassName="text-orange-600 text-lg sm:text-xl font-bold mb-2 drop-shadow-lg"
              subtitleClassName="text-gray-700 text-sm"
              overlayClassName="bg-gradient-to-br from-orange-50/20 to-yellow-50/20"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
