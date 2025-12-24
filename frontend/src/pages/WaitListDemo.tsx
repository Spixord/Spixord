// import React, { useEffect, useRef, useState } from 'react';
// import { gsap } from 'gsap';
// import Logo from '@assets/svg/logo';
// import carDemo from '@assets/video/cardemo.MP4';
// import roomDemo from '@assets/video/roomdemo.MP4';
//
// const DemoHeroSection = () => {
//     const [currentVideoIndex, setCurrentVideoIndex] = useState(0);
//     const [isDragging, setIsDragging] = useState(false);
//     const videoRef = useRef<HTMLVideoElement>(null);
//     const dragStartX = useRef(0);
//     const dragThreshold = 50;
//
//     const videos = [carDemo, roomDemo];
//
//     const animationRef = useRef<gsap.core.Tween | null>(null);
//
//     const handleVideoEnd = () => {
//         setCurrentVideoIndex((prev) => (prev + 1) % videos.length);
//     };
//
//     const handleDragStart = (e: React.MouseEvent | React.TouchEvent) => {
//         setIsDragging(true);
//         dragStartX.current = 'touches' in e ? e.touches[0].clientX : e.clientX;
//     };
//
//     const handleDragEnd = (e: React.MouseEvent | React.TouchEvent) => {
//         if (!isDragging) return;
//
//         const endX =
//             'changedTouches' in e ? e.changedTouches[0].clientX : e.clientX;
//         const diff = dragStartX.current - endX;
//
//         if (Math.abs(diff) > dragThreshold) {
//             if (diff > 0) {
//                 // Dragged left - next video
//                 setCurrentVideoIndex((prev) => (prev + 1) % videos.length);
//             } else {
//                 // Dragged right - previous video
//                 setCurrentVideoIndex(
//                     (prev) => (prev - 1 + videos.length) % videos.length
//                 );
//             }
//         }
//
//         setIsDragging(false);
//     };
//
//     useEffect(() => {
//         if (animationRef.current) animationRef.current.kill();
//         const element = document.querySelector('.rotating-gradient');
//         if (element) {
//             animationRef.current = gsap.to(element, {
//                 rotation: '+=360',
//                 transformOrigin: '50% 50%',
//                 ease: 'none',
//                 duration: 20,
//                 repeat: -1,
//             });
//         }
//         return () => {
//             if (animationRef.current) animationRef.current.kill();
//         };
//     }, []);
//
//     return (
//         <div className="relative flex h-screen w-full overflow-hidden bg-black">
//             {/* Gradient background */}
//             <div className="rotating-gradient absolute bottom-[-50vw] left-1/2 h-[125vw] w-[125vw] -translate-x-1/2 rounded-full bg-[linear-gradient(to_top_right,transparent,transparent,#426ff5,#42b6f5,#425af5,#ad42f5,#f2e3aa,#ad0540,transparent,transparent)] opacity-65 sm:bottom-[-85vw] md:bottom-[-90vw] lg:bottom-[-100vw]" />
//
//             {/* Foreground */}
//             <div className="relative z-10 flex h-full w-full justify-center px-4 py-6 backdrop-blur-3xl sm:px-8 lg:px-20 lg:py-10">
//                 {/* Logo */}
//                 <span className="fixed top-5 left-5">
//                     <Logo width={'20px'} classname="w-32 sm:w-56" />
//                 </span>
//                 <div className="fixed right-5 bottom-5 flex items-center space-x-4">
//                     <span>
//                         <a href="https://www.instagram.com/spixordofficial/">
//                             <svg
//                                 xmlns="http://www.w3.org/2000/svg"
//                                 width="24"
//                                 height="24"
//                                 viewBox="0 0 24 24"
//                                 fill="none"
//                                 stroke="#ffffff"
//                                 strokeWidth="2"
//                                 strokeLinecap="round"
//                                 strokeLinejoin="round"
//                             >
//                                 <rect
//                                     x="2"
//                                     y="2"
//                                     width="20"
//                                     height="20"
//                                     rx="5"
//                                     ry="5"
//                                 />
//                                 <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
//                                 <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
//                             </svg>
//                         </a>
//                     </span>
//                     <span>
//                         <a href="https://www.linkedin.com/company/spixord/">
//                             <svg
//                                 fill="#ffffff"
//                                 width="25"
//                                 height="25"
//                                 viewBox="0 0 24 24"
//                                 xmlns="http://www.w3.org/2000/svg"
//                             >
//                                 <path
//                                     fillRule="evenodd"
//                                     d="M4,2 L20,2 C21.1045695,2 22,2.8954305 22,4 L22,20 C22,21.1045695 21.1045695,22 20,22 L4,22 C2.8954305,22 2,21.1045695 2,20 L2,4 C2,2.8954305 2.8954305,2 4,2 Z M4,4 L4,20 L20,20 L20,4 L4,4 Z M11.4521492,9.45214919 C11.935252,9.15825757 12.4822556,9 13,9 L14,9 C15.3939534,9 17,10.1471761 17,12 L17,16 L15,16 L15,12 C15,11.4242524 14.4060466,11 14,11 L13,11 C12.5939534,11 12,11.4242524 12,12 L12,16 L10,16 L10,9 L11,9 L11.4521492,9.45214919 Z M8,8 C7.44771525,8 7,7.55228475 7,7 C7,6.44771525 7.44771525,6 8,6 C8.55228475,6 9,6.44771525 9,7 C9,7.55228475 8.55228475,8 8,8 Z M9,16 L7,16 L7,9 L9,9 L9,16 Z"
//                                 />
//                             </svg>
//                         </a>
//                     </span>
//                 </div>
//
//                 {/* Hero text */}
//                 <div className="relative flex w-full flex-col items-center justify-center px-2 text-center">
//                     <div className="flex h-full w-full max-w-3xl flex-col items-center justify-center gap-y-3 sm:gap-y-4 lg:gap-y-6">
//                         <div className="mt-20 rounded-xl ring-4 ring-purple-800">
//                             <video
//                                 ref={videoRef}
//                                 className="h-[360px] w-full cursor-grab rounded-xl object-cover active:cursor-grabbing max-md:h-[250px]"
//                                 autoPlay
//                                 muted
//                                 playsInline
//                                 onEnded={handleVideoEnd}
//                                 onMouseDown={handleDragStart}
//                                 onMouseUp={handleDragEnd}
//                                 onTouchStart={handleDragStart}
//                                 onTouchEnd={handleDragEnd}
//                                 key={currentVideoIndex}
//                             >
//                                 <source
//                                     src={videos[currentVideoIndex]}
//                                     type="video/mp4"
//                                 />
//                             </video>
//                         </div>
//                         <div className="mt-3 flex gap-2">
//                             {videos.map((_, index) => (
//                                 <button
//                                     key={index}
//                                     onClick={() => setCurrentVideoIndex(index)}
//                                     className={`h-2 cursor-pointer rounded-full transition-all ${
//                                         index === currentVideoIndex
//                                             ? 'w-8 bg-purple-500'
//                                             : 'w-2 bg-neutral-50'
//                                     }`}
//                                     aria-label={`Go to video ${index + 1}`}
//                                 />
//                             ))}
//                         </div>
//                         <span className="md:text-md text-sm leading-relaxed text-neutral-50/70 sm:text-base">
//                             We&#39;re 3D creators too 😊. We know the pain of
//                             clunky tools, endless revisions, lost files, version
//                             chaos, and broken exports between software. Teams
//                             still send ZIPs around because there&#39;s no merge
//                             or sync system built for 3D 🤯. Spixord is our
//                             answer, an ecosystem with an industry-standard web
//                             editor, an integrated 3D asset marketplace, cloud
//                             rendering, version control, and collaboration tools
//                             built for modern creators 💪. Follow Spixord now,
//                             early access drops soon.
//                         </span>
//                     </div>
//                 </div>
//             </div>
//         </div>
//     );
// };
//
// export const WaitListDemo = () => (
//     <div className="min-h-screen">
//         <DemoHeroSection />
//     </div>
// );
