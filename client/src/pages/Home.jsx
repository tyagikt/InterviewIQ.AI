import React, { useState } from "react";
import Navbar from "../components/Navbar";
import { useSelector } from "react-redux";
import { motion } from "framer-motion";
import {
  BsRobot,
  BsMic,
  BsClock,
  BsBarChart,
  BsFileEarmarkText,
} from "react-icons/bs";
import { HiSparkles } from "react-icons/hi";
import { useNavigate } from "react-router-dom";
import AuthModel from "../components/AuthModel";
import hrImg from "../assets/HR.png";
import techImg from "../assets/tech.png";
import confidenceImg from "../assets/confi.png";
import creditImg from "../assets/credit.png";
import evalImg from "../assets/ai-ans.png";
import resumeImg from "../assets/resume.png";
import pdfImg from "../assets/pdf.png";
import analyticsImg from "../assets/history.png";
import Footer from "../components/Footer";
import { usePreferences } from "../context/PreferencesContext";

function Home() {
  const { userData, authLoading } = useSelector((state) => state.user);
  const { t } = usePreferences();
  const [showAuth, setShowAuth] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#f3f3f3] dark:bg-slate-950 text-gray-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar />

      <div className="flex-1 px-6 py-20">
        <div className="max-w-6xl mx-auto">
          <div className="flex justify-center mb-6">
            <div className="bg-gray-100 dark:bg-slate-900 border border-transparent dark:border-slate-800 text-gray-600 dark:text-slate-300 text-sm px-4 py-2 rounded-full flex items-center gap-2">
              <HiSparkles size={16} className="text-green-600 dark:text-emerald-400" />
              {t("home.badge")}
            </div>
          </div>

          <div className="text-center mb-28">
            <motion.h1
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl md:text-6xl font-semibold leading-tight max-w-4xl mx-auto"
            >
              {t("home.heroTitlePrefix")}{" "}
              <span className="relative inline-block">
                <span className="bg-green-100 dark:bg-emerald-950/70 text-green-600 dark:text-emerald-400 px-5 py-1 rounded-full inline-block">
                  {t("home.heroTitleHighlight")}
                </span>
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8 }}
              className="text-gray-500 dark:text-slate-400 mt-6 max-w-2xl mx-auto text-lg"
            >
              {t("home.heroSubtitle")}
            </motion.p>

            <div className="flex flex-wrap justify-center gap-4 mt-10">
              <motion.button
                onClick={() => {
                  if (!userData && !authLoading) {
                    setShowAuth(true);
                    return;
                  }
                  navigate("/interview");
                }}
                whileHover={{ opacity: 0.9, scale: 1.03 }}
                whileTap={{ opacity: 1, scale: 0.98 }}
                className="bg-black dark:bg-emerald-600 text-white px-10 py-3 rounded-full hover:opacity-90 transition shadow-md cursor-pointer"
              >
                {t("home.startInterview")}
              </motion.button>

              <motion.button
                onClick={() => {
                  if (!userData && !authLoading) {
                    setShowAuth(true);
                    return;
                  }
                  navigate("/history");
                }}
                whileHover={{ opacity: 0.9, scale: 1.03 }}
                whileTap={{ opacity: 1, scale: 0.98 }}
                className="border border-gray-300 dark:border-slate-700 bg-white/50 dark:bg-slate-900 px-10 py-3 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                {t("home.viewHistory")}
              </motion.button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-center items-center gap-10 mb-28">
            {[
              {
                icon: <BsRobot size={24} />,
                step: t("home.step1Label"),
                title: t("home.step1Title"),
                desc: t("home.step1Desc"),
              },
              {
                icon: <BsMic size={24} />,
                step: t("home.step2Label"),
                title: t("home.step2Title"),
                desc: t("home.step2Desc"),
              },
              {
                icon: <BsClock size={24} />,
                step: t("home.step3Label"),
                title: t("home.step3Title"),
                desc: t("home.step3Desc"),
              },
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 60 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 + index * 0.2 }}
                whileHover={{ rotate: 0, scale: 1.06 }}
                className={`
                  relative bg-white dark:bg-slate-900 rounded-3xl border-2 border-green-100 dark:border-slate-800
                  hover:border-green-500 p-10 w-80 max-w-[90%] shadow-md hover:shadow-2xl
                  transition-all duration-300
                  ${index === 0 ? "rotate-[-4deg]" : ""}
                  ${index === 1 ? "rotate-[3deg] md:-mt-6 shadow-xl" : ""}
                  ${index === 2 ? "rotate-[-3deg]" : ""}
                `}
              >
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-white dark:bg-slate-900 border-2 border-green-500 text-green-600 dark:text-emerald-400 w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg">
                  {item.icon}
                </div>
                <div className="pt-10 text-center">
                  <div className="text-xs text-green-600 dark:text-emerald-400 font-semibold mb-2 tracking-wider">
                    {item.step}
                  </div>
                  <h3 className="font-semibold mb-3 text-lg">{item.title}</h3>
                  <p className="text-sm text-gray-500 dark:text-slate-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mb-32">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl font-semibold text-center mb-16"
            >
              {t("home.capabilitiesTitlePrefix")}{" "}
              <span className="text-green-600 dark:text-emerald-400">
                {t("home.capabilitiesTitleHighlight")}
              </span>
            </motion.h2>

            <div className="grid md:grid-cols-2 gap-10">
              {[
                {
                  image: evalImg,
                  icon: <BsBarChart size={20} />,
                  title: t("home.cap1Title"),
                  desc: t("home.cap1Desc"),
                },
                {
                  image: resumeImg,
                  icon: <BsFileEarmarkText size={20} />,
                  title: t("home.cap2Title"),
                  desc: t("home.cap2Desc"),
                },
                {
                  image: pdfImg,
                  icon: <BsFileEarmarkText size={20} />,
                  title: t("home.cap3Title"),
                  desc: t("home.cap3Desc"),
                },
                {
                  image: analyticsImg,
                  icon: <BsBarChart size={20} />,
                  title: t("home.cap4Title"),
                  desc: t("home.cap4Desc"),
                },
              ].map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="flex flex-col md:flex-row items-center gap-8">
                    <div className="w-full md:w-1/2 flex justify-center">
                      <img
                        src={item.image}
                        alt={item.title}
                        className="w-full h-auto object-contain max-h-64 rounded-2xl"
                      />
                    </div>

                    <div className="w-full md:w-1/2">
                      <div className="bg-green-50 dark:bg-emerald-950/60 text-green-600 dark:text-emerald-400 w-12 h-12 rounded-xl flex items-center justify-center mb-6">
                        {item.icon}
                      </div>
                      <h3 className="font-semibold mb-3 text-xl">{item.title}</h3>
                      <p className="text-gray-500 dark:text-slate-400 text-sm leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="mb-32">
            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="text-4xl font-semibold text-center mb-16"
            >
              {t("home.modesTitlePrefix")}{" "}
              <span className="text-green-600 dark:text-emerald-400">
                {t("home.modesTitleHighlight")}
              </span>
            </motion.h2>

            <div className="grid md:grid-cols-2 gap-10">
              {[
                {
                  img: hrImg,
                  title: t("home.mode1Title"),
                  desc: t("home.mode1Desc"),
                },
                {
                  img: techImg,
                  title: t("home.mode2Title"),
                  desc: t("home.mode2Desc"),
                },
                {
                  img: confidenceImg,
                  title: t("home.mode3Title"),
                  desc: t("home.mode3Desc"),
                },
                {
                  img: creditImg,
                  title: t("home.mode4Title"),
                  desc: t("home.mode4Desc"),
                },
              ].map((mode, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  whileHover={{ y: -6 }}
                  className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-3xl p-8 shadow-sm hover:shadow-xl transition-all"
                >
                  <div className="flex items-center justify-between gap-6">
                    <div className="w-1/2">
                      <h3 className="font-semibold text-xl mb-3">
                        {mode.title}
                      </h3>
                      <p className="text-gray-500 dark:text-slate-400 text-sm leading-relaxed">
                        {mode.desc}
                      </p>
                    </div>

                    <div className="w-1/2 flex justify-end">
                      <img
                        src={mode.img}
                        alt={mode.title}
                        className="w-28 h-28 object-contain"
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showAuth && <AuthModel onClose={() => setShowAuth(false)} />}

      <Footer />
    </div>
  );
}

export default Home;
