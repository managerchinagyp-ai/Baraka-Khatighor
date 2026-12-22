# Baraka Khatighor

Create a modern, mobile-first, single-page landing website for a Bangladeshi brand called "বারাকা খাঁটিঘর" (English: Baraka Khatighor). The website content must be in Bengali (Bangla), with a clean Bengali-friendly font such as Hind Siliguri or Noto Sans Bengali. Use semantic HTML, CSS and a little JavaScript, fully responsive, fast loading, and easy to edit.
About the brand
Baraka Khatighor sells pure (খাঁটি) products sourced directly from villages, with no chemicals, no adulteration and no artificial color or smell. Current products: pure gawa ghee (main product, sold in 500g and 1kg), pure mustard oil, pure honey, and pure gur (jaggery). More organic and village products will be added later, so the product section must be easy to extend with new product cards.
Brand look and feel
Logo: a house outline with two green leaves, with the text "BARAKA KHATIGHOR". Colors: warm orange or terracotta for the house, leaf green as the accent, dark green text, and a soft cream background. Feeling: trustworthy, earthy, village-fresh, premium but simple. Use rounded corners, soft shadows, and generous spacing. Leave a placeholder spot for the logo image.
Page sections, in this order
1.  Sticky top bar with the logo, menu links (পণ্য, কেন আমরা, অর্ডার, যোগাযোগ) and a small "অর্ডার করুন" button.
2.  Hero section: big headline "গ্রামের বিশুদ্ধ স্বাদ", sub-headline "সরাসরি গ্রাম থেকে সংগ্রহ করা খাঁটি ঘি, সরিষার তেল, মধু আর গুড়, এবার পৌঁছে যাবে আপনার ঘরে।" Two buttons: "এখনই অর্ডার করুন" (scrolls to the order form) and "হোয়াটসঅ্যাপে মেসেজ করুন" (opens WhatsApp). Background: a soft blurred village field with grazing cows, and a granular gawa ghee bowl image beside the text. Use placeholder images.
3.  About us: a short, warm paragraph saying we collect pure products directly from village farms and farmers, with no adulteration, and our goal is to bring the real taste and purity of the village to every family's table.
4.  Products: a card grid with image placeholder, name, a one-line description, available sizes, and an "অর্ডার করুন" button on each card. Cards: খাঁটি গাওয়া ঘি (500g and 1kg, highlighted as the main product with a "সেরা পণ্য" badge), খাঁটি সরিষার তেল, খাঁটি মধু, খাঁটি গুড়, and one "শিগগিরই আসছে" card for upcoming products. Clicking an order button should pre-select that product in the order form. Do not show prices unless I add them in a simple editable list at the top of the code.
5.  Why choose us: four to five icon cards: সরাসরি গ্রাম থেকে সংগ্রহ, ১০০% কেমিক্যাল ফ্রি, ভেজালমুক্ত ও বিশুদ্ধ, যত্নে প্যাকেজিং, ঘরে ঘরে ডেলিভারি.
6.  How to order: four simple steps: পছন্দের পণ্য বেছে নিন, ফর্ম পূরণ করুন বা হোয়াটসঅ্যাপে মেসেজ দিন, আমরা ফোনে অর্ডার নিশ্চিত করব, পণ্য পৌঁছে যাবে আপনার ঠিকানায়.
7.  Order form with fields: নাম, মোবাইল নম্বর, পূর্ণ ঠিকানা (জেলা, থানা, গ্রাম/এলাকা), পণ্য (dropdown that can select multiple products), পরিমাণ (for example 500g, 1kg, and a quantity number), অতিরিক্ত মন্তব্য. Add validation, with a Bangladeshi mobile number check. On submit, show a thank-you message in Bengali, and send the order details to my WhatsApp number as a prefilled message. Also include a clean way to connect the form to Google Sheets or Formspree later, with a clear comment in the code on where to put the link.
8.  Customer reviews: a section for two or three review cards with placeholder text I can replace later.
9.  Contact and footer: phone and WhatsApp number 01878253647 as tap-to-call and tap-to-WhatsApp links (use the Bangladesh country code 880 for the WhatsApp link), a link to our Facebook page "বারাকা খাঁটিঘর", and the footer line "বারাকা খাঁটিঘর | গ্রামের বিশুদ্ধ স্বাদ".
10.  A floating WhatsApp button fixed at the bottom corner on all screens, and a floating call button on mobile.
Extra requirements
Smooth scrolling, subtle fade-in animations on scroll, good contrast and large readable Bengali text on mobile, SEO title and meta description in Bengali, Open Graph tags for Facebook sharing, and lazy-loaded images. Keep all text, phone number, product list and images in one clearly labeled config area at the top so a non-programmer can edit them easily. Give me the complete code in one file that I can run directly, and tell me step by step how to publish it for free.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://baraka-khatighor.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/ba93984c-698d-4a67-b9be-c85d931e51a5).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
