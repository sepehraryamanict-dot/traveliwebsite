import styles from '../../../components/products/gallery-hero.module.css';
import experience from '../../../components/products/gallery-experience.module.css';
export default function Loading() {
  return <main id="main" className={styles.catalog} aria-busy="true"><h1 className="py-10 text-3xl font-bold">گالری سفر</h1><p role="status">در حال دریافت تصاویر…</p><div className={styles.catalogGrid} aria-hidden="true">{[0,1,2].map(id=><div key={id} className={experience.skeleton} />)}</div></main>;
}
