import Image from 'next/image';
export function BrandLogo({ dark = false }: { dark?: boolean } = {}) {
  return <span className="traveli-brand-logo"><Image src={dark ? '/images/traveli-logo-dark.png' : '/images/traveli-logo-transparent.png'} alt="TRAVELI — هنر سفر و ماجراجویی" width={2089} height={627} sizes="(max-width: 850px) 150px, 230px" /></span>;
}
