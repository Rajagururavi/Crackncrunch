
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function PrepareGift() {
  const router = useRouter();
  const [gift, setGift] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    try {
      const savedGift = sessionStorage.getItem("selectedGift");

      if (!savedGift) {
        router.replace("/customize-gift");
        return;
      }

      setGift(JSON.parse(savedGift));
    } catch (error) {
      console.error("Gift loading error:", error);
      router.replace("/customize-gift");
    } finally {
      setLoading(false);
    }
  }, [router]);

  if (loading || !gift) {
    return (
      <main className="prepare-page">
        <h2>Loading Your Gift...</h2>
      </main>
    );
  }

  return (
    <main className="prepare-page">

      <div className="prepare-card">

        <h1>Prepare Your Customized Gift</h1>

        <img
          src={gift.boxImage}
          alt={gift.boxName}
        />

        <h2>{gift.boxName}</h2>

        <p>{gift.products} Products</p>

        <h3>Selected Weight: {gift.weight}</h3>

        <h2>
          Box Price: ₹{gift.boxPrice.toLocaleString("en-IN")}
        </h2>

        <p>
          Your gift box is ready for customization!
        </p>

      </div>

    </main>
  );
}