import { ExternalLink, Search } from 'lucide-react';

interface AboutPageProps {
  onGoToSearch: () => void;
  onGoToCourse: () => void;
}

const APP_FEATURES = [
  {
    title: 'বহুমুখী হাদিস ও রেফারেন্স যাচাই',
    desc: 'যেকোনো আরবি মতন, আরবি সনদ, বাংলা বা ইংরেজি অনুবাদ কিংবা কিতাবের নম্বর ও অধ্যায়ের রেফারেন্স লিখে সরাসরি হাদিসের সত্যতা ও মান যাচাই করা যায়।',
  },
  {
    title: 'হাদিসের মূল মান ও গভীর উপ-শ্রেণিবিন্যাস',
    desc: 'কেবল সহীহ বা যয়ীফ নয়—সহীহ লিযাতিহি/লিগাইরিহি, হাসান, যয়ীফ জিদ্দান, মাওযু, মুতাওয়াতির/আহাদ (মাশহূর, আযীয, গারীব), মারফূ/মাওকুফ/মাকতূ এবং মুত্তাসিল/মুরসাল/মুনকাতি স্তর স্পষ্টভাবে দেখানো হয়।',
  },
  {
    title: 'ব্যবহারিক অবস্থান ও রঙ-নির্দেশিত সিদ্ধান্ত',
    desc: 'হাদিসের মানের নিচেই স্পষ্ট বাংলায় জানানো হয় হাদিসটি বিশ্বাস করা বাধ্যতামূলক কি না, পূর্ণ গ্রহণযোগ্য কি না, কেবল শর্তসাপেক্ষে ফাযায়েলের জন্য নেওয়া যাবে কি না, নাকি সুস্পষ্ট মিথ্যা ও বর্জনীয়।',
  },
  {
    title: 'পূর্ণাঙ্গ আরবি সনদ, মতন ও বাংলা-ইংরেজি অনুবাদ',
    desc: 'হাদিসের মূল আরবি সনদ ও মতন ক্লাসিক্যাল আরবি ফন্টে (Amiri) প্রদর্শিত হয় এবং এক ক্লিকেই আরবি সনদসহ মূল পাঠ বা সম্পূর্ণ রিপোর্ট কপি করা যায়।',
  },
  {
    title: 'বিস্তৃত তাখরীজ ও একাধিক মুখ্য সনদ ধারা',
    desc: 'কুতুবে সিত্তাহসহ মুসনাদে আহমাদ, দারেমী, মুয়াত্তা, ইবনে হিব্বান, হাকিম, তাবারানী, বায়হাকী, ইবনে আবী শায়বাহ, মিশকাত ও সিলসিলাসহ সব প্রামাণ্য গ্রন্থের রেফারেন্স ও মুখ্য সনদ ধারা দেখানো হয়।',
  },
  {
    title: 'সম্পূর্ণ রিজাল টাইমলাইন ও জারহ-তাদীল',
    desc: 'সাহাবী থেকে সংকলক ইমাম পর্যন্ত সনদের প্রতিটি রাবীর বাংলা ও আরবি নাম, পরিচয়, তাবাকা, হিজরি ওফাত, রিজাল ইমামদের উদ্ধৃতি এবং সনদ সংযোগ ধারাবাহিকভাবে তুলে ধরা হয়।',
  },
  {
    title: 'ইলল (সূক্ষ্ম ত্রুটি) যাচাই, মুহাদ্দিসগণের রায় ও মতভেদ',
    desc: 'ইরসাল, ইদরাজ, শায ও তাদলীসের মতো সূক্ষ্ম ত্রুটি পরীক্ষা, বিখ্যাত মুহাদ্দিসগণের পৃথক রায় ও গ্রেডিং এবং আলেমদের মতভেদ (ইখতিলাফ) বিশ্লেষণ করা হয়।',
  },
  {
    title: 'হাদিসের ব্যাখ্যা, শিক্ষা ও অনুরূপ সহীহ/হাসান বিকল্প',
    desc: 'হাদিসের প্রাসঙ্গিক ব্যাখ্যা ও ৩–৫টি গভীর শিক্ষণীয় দিক ছাড়াও বিশেষ করে যয়ীফ ও জাল বর্ণনার ক্ষেত্রে একই অর্থে কোনো সহীহ বা হাসান হাদিস আছে কি না তা সংক্ষেপে দেখানো হয়।',
  },
  {
    title: 'ফলো-আপ প্রশ্নোত্তর, ইতিহাস ও পরিভাষা অভিধান',
    desc: 'যাচাইকৃত হাদিস নিয়ে নির্দিষ্ট রাবী বা ব্যাখ্যা সম্পর্কে সরাসরি প্রশ্ন করার সুবিধা, ব্রাউজারে যাচাইয়ের ইতিহাস সংরক্ষণ এবং হাদিসের পরিভাষা অভিধান ও মূলনীতির পূর্ণাঙ্গ নির্দেশিকা রয়েছে।',
  },
];

export function AboutPage({ onGoToSearch, onGoToCourse }: AboutPageProps) {
  return (
    <section className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-14 space-y-10">
      {/* Editorial Intro */}
      <div className="border-b border-[#E5DFD3] pb-7 dark:border-[#2C2925] space-y-3">
        <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
          অ্যাপ পরিচিতি ও ফিচারসমূহ
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
          তাহকীকুল হাদিস (Tahqiqul Hadith) সম্পর্কে
        </h1>
        <p className="max-w-3xl text-base leading-[1.8] text-[#57534E] dark:text-[#A8A29E]">
          তাহকীকুল হাদিস হলো বাংলা ভাষাভাষী পাঠক, তালিবে ইলম ও গবেষকদের জন্য নির্মিত একটি সহজ ও একাডেমিক মানদণ্ডভিত্তিক হাদিস ও সনদ যাচাই প্লাটফর্ম—যেখানে হাদিসের মান, রাবী পরম্পরা, তাখরীজ, সূক্ষ্ম ত্রুটি ও প্রামাণ্য ব্যাখ্যা এক জায়গায় সাজানোভাবে পাওয়া যায়।
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGoToSearch}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#115E46] px-5 text-sm font-medium text-white hover:bg-[#0D4A37] dark:bg-[#10B981] dark:text-[#052E16] dark:hover:bg-[#34D399] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>হাদিস যাচাই করুন</span>
          </button>
          <button
            type="button"
            onClick={onGoToCourse}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#E5DFD3] bg-white px-4 text-sm font-medium text-[#1C1917] hover:bg-[#F5F1E8] dark:border-[#2C2925] dark:bg-[#1B1917] dark:text-[#EAE6DF] dark:hover:bg-[#25221E] transition-colors whitespace-nowrap cursor-pointer"
          >
            <span>পরিভাষা ও মূলনীতি দেখুন</span>
          </button>
        </div>
      </div>

      {/* Complete Feature List */}
      <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-6">
        <div className="border-b border-[#EFEAE0] pb-4 dark:border-[#2C2925]">
          <h2 className="font-display text-2xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
            অ্যাপের সমস্ত ফিচারসমূহ
          </h2>
          <p className="mt-1 text-sm text-[#78716C] dark:text-[#A8A29E]">
            হাদিস যাচাই থেকে শুরু করে পরিভাষা অভিধান পর্যন্ত তাহকীকুল হাদিসের পূর্ণাঙ্গ সুবিধাবলি
          </p>
        </div>

        <ol className="divide-y divide-[#EFEAE0] dark:divide-[#2C2925]">
          {APP_FEATURES.map((feat, idx) => (
            <li key={feat.title} className="py-4 first:pt-1 last:pb-0">
              <h3 className="font-display text-base sm:text-lg font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
                <span className="font-mono-tabular text-sm text-[#115E46] dark:text-[#34D399] mr-2.5">
                  {idx + 1}.
                </span>
                {feat.title}
              </h3>
              <p className="mt-1.5 max-w-3xl text-sm sm:text-base leading-[1.75] text-[#44403C] dark:text-[#D6D3CD]">
                {feat.desc}
              </p>
            </li>
          ))}
        </ol>
      </div>

      {/* Developer Attribution & Contact */}
      <div className="rounded-2xl border border-[#E5DFD3] bg-white p-6 sm:p-8 dark:border-[#2C2925] dark:bg-[#1B1917] space-y-3">
        <p className="text-xs font-medium text-[#78716C] dark:text-[#A8A29E]">
          নির্মাতা ও যোগাযোগ
        </p>
        <p className="font-display text-xl font-semibold text-[#1C1917] dark:text-[#F5F2EB]">
          Created by Muhammad Aslam Uddin
        </p>
        <p className="text-sm text-[#44403C] dark:text-[#D6D3CD] flex flex-wrap items-center gap-2">
          <span className="font-medium">Contact :</span>
          <a
            href="https://www.facebook.com/md.aslam.uddin.arari"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-[#115E46] hover:underline dark:text-[#34D399] break-all"
          >
            <span>https://www.facebook.com/md.aslam.uddin.arari</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </a>
        </p>
      </div>
    </section>
  );
}
