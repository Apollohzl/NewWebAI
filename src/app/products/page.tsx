'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ProductsPage() {
  const router = useRouter();

  useEffect(() => {
    const goBack = () => {
      if (window.history.length > 1) {
        router.back();
      } else {
        router.push('/');
      }
    };
    
    const timer = setTimeout(goBack, 100);
    return () => clearTimeout(timer);
  }, [router]);

  return null;
}
