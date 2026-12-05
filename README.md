# ሩሆቦት ሙሉ ወንጌል — የምዕመናን እና የአገልግሎት ዳታቤዝ (Ruhobot Mulu Wengel Church Database)

በስልክም በኮምፒውተርም በቀላሉ የሚሰራ፣ ከSupabase `members` ሠንጠረዥ ጋር የተገናኘ የምዕመናን እና የአገልግሎት ክፍሎች ዳታቤዝ ዌብ አፕ (React + Vite + Tailwind CSS + Supabase)።

## 1. የSupabase `members` ሠንጠረዥ መፍጠር
1. ወደ [Supabase](https://supabase.com) ፕሮጀክትዎ ይግቡ።
2. በግራ በኩል **SQL Editor** የሚለውን ይክፈቱ።
3. በዚህ ፕሮጀክት ውስጥ የሚገኘውን `supabase/schema.sql` ሙሉ ኮድ ገልብጠው (Copy/Paste) **Run** ይጫኑ።

## 2. የEmail እና Password መግቢያ (Authentication)
1. በSupabase Dashboard ውስጥ **Authentication → Users → Add user** በመጫን የአስተዳዳሪ Email እና Password ይፍጠሩ።

## 3. በGitHub እና Vercel ላይ በነጻ መጫን (Deploy)
1. ይህንን ፕሮጀክት ወደ GitHub Repository ይጫኑት።
2. [Vercel](https://vercel.com) ላይ **Add New Project** ብለው የGitHub ሪፖዚተሪውን ይምረጡ።
3. በ**Environment Variables** ክፍል ውስጥ የሚከተሉትን ሁለት ቁልፎች ከSupabase (**Project Settings → API**) ያስገቡ፦
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy** ይጫኑ።
