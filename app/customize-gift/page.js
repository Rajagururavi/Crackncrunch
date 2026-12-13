"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import "./customize-gift.css";
const giftBoxes = [
  {
    id: 1,
    name: "Classic Gift Box",
    products: 4,
    price: 799,
    image: "/gift-boxes/classic-gift-box.png",
  },
  {
    id: 2,
    name: "Premium Gift Box",
    products: 6,
    price: 1199,
    image: "/gift-boxes/premium-gift-box.png",
    popular: true,
  },
  {
    id: 3,
    name: "Luxury Gift Box",
    products: 8,
    price: 1499,
    image: "/gift-boxes/luxury-gift-box.png",
  },
];
const weightOptions = ["50 g", "80 g", "100 g", "120 g"];
function GiftLogo() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M8 25h48v33H8z" fill="#b47720" />
      <path d="M5 19h54v11H5z" fill="#d59a38" />
      <path d="M28 19h8v39h-8z" fill="#f6d99b" />
      <path d="M32 19C10 19 12 3 23 5c7 1 9 9 9 14" fill="none" stroke="#b47720" strokeWidth="3" />
      <path d="M32 19C54 19 52 3 41 5c-7 1-9 9-9 14" fill="none" stroke="#b47720" strokeWidth="3" />
    </svg>
  );
}
function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4 21v-2.2a8 8 0 0 1 16 0V21z" />
    </svg>
  );
}
function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M2 3h2l2.5 12.5a2 2 0 0 0 2 1.5h9.8a2 2 0 0 0 2-1.6L22 8H5" />
      <circle cx="9" cy="21" r="1.3" />
      <circle cx="18" cy="21" r="1.3" />
    </svg>
  );
}
export default function CustomizeGift() {
  const router = useRouter();
  const [selectedBox, setSelectedBox] = useState(null);
  const [selectedWeight, setSelectedWeight] = useState(null);
  const [preparingGift, setPreparingGift] = useState(false);
  const [customer, setCustomer] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [checkingLogin, setCheckingLogin] = useState(true);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const profileRef = useRef(null);
  useEffect(() => {
    let active = true;
    async function checkLogin() {
      try {
        const response = await fetch("/api/users/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });
        const data = await response.json();
        if (active && response.ok && data.success && data.user) {
          setCustomer(data.user);
          try {
            const oldUser = JSON.parse(localStorage.getItem("user") || "{}");
            localStorage.setItem(
              "user",
              JSON.stringify({
                ...oldUser,
                ...data.user,
                logged_in: true,
                full_name: data.user.name || oldUser.full_name || "",
              })
            );
          } catch (error) {
            console.error("Local storage error:", error);
          }
        } else if (active) {
          setCustomer(null);
        }
      } catch (error) {
        console.error("Login status error:", error);
        if (active) {
          setCustomer(null);
        }
      } finally {
        if (active) {
          setCheckingLogin(false);
        }
      }
    }
    checkLogin();
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    function handleOutsideClick(event) {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    }
    function handleEscape(event) {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);
  async function handleLogout() {
    if (logoutLoading) return;
    setLogoutLoading(true);
    try {
      const response = await fetch("/api/users/logout", {
        method: "POST",
        credentials: "include",
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        alert(data.message || "Logout failed. Please try again.");
        return;
      }
      localStorage.removeItem("user");
      setCustomer(null);
      setProfileOpen(false);
    } catch (error) {
      console.error("Logout error:", error);
      alert("Something went wrong. Please try again.");
    } finally {
      setLogoutLoading(false);
    }
  }
  function handleSelectBox(box) {
    setSelectedBox(box);
    setSelectedWeight(null);
  }
  function handleSelectWeight(weight) {
    setSelectedWeight(weight);
  }
  function handlePrepareGift() {
    if (!selectedBox || !selectedWeight || preparingGift) {
      return;
    }
    const giftData = {
      boxId: selectedBox.id,
      boxName: selectedBox.name,
      products: selectedBox.products,
      boxPrice: selectedBox.price,
      boxImage: selectedBox.image,
      weight: selectedWeight,
    };
    try {
      sessionStorage.setItem("selectedGift", JSON.stringify(giftData));
      setPreparingGift(true);
      setTimeout(() => {
        router.push("/customize-gift/prepare-gift");
      }, 2200);
    } catch (error) {
      console.error("Gift storage error:", error);
      alert("Unable to save your gift selection. Please try again.");
    }
  }
  return (
    <main className="gift-page">
      <div className="gift-bg-decor" aria-hidden="true">
        <div className="bg-ribbon bg-ribbon-left" />
        <div className="bg-ribbon bg-ribbon-right" />
        <div className="bg-flower bg-flower-left">
          ✿
        </div>
        <div className="bg-flower bg-flower-right">
          ✿
        </div>
        <div className="bg-gift bg-gift-left">
          <div className="decor-gift-box">
            <span />
          </div>
        </div>
        <div className="bg-gift bg-gift-right">
          <div className="decor-gift-box">
            <span />
          </div>
        </div>
        <div className="bg-bottom-ribbon bg-bottom-left" />
        <div className="bg-bottom-ribbon bg-bottom-right" />
      </div>
      <header className="gift-navbar">
        <a href="/" className="gift-brand">
          <div className="gift-brand-logo">
            <GiftLogo />
          </div>
          <div className="gift-brand-text">
            <h2>CRACK N CRUNCH</h2>
            <p>Gifts Filled with Happiness</p>
          </div>
        </a>
        <nav className="gift-nav-links">
          <a href="/">Home</a>
          <a href="/shop">Shop</a>
          <a href="/customize-gift" className="active">Customize Gift</a>
          <a href="/about">About</a>
          <a href="/contact">Contact</a>
        </nav>
        <div className="gift-nav-icons">
          <div className="gift-profile-wrapper" ref={profileRef}>
            {checkingLogin ? (
              <span className="gift-profile-loading">...</span>
            ) : customer ? (
              <div className="gift-customer-menu">
                <button type="button" className={`gift-customer-name ${
                  profileOpen ? "profile-active" : ""
                }`} onClick={() => setProfileOpen((prev) => !prev)} aria-expanded={profileOpen} >
                  <UserIcon />
                  <span>
                    {customer.name || "Customer"}
                  </span>
                  <span className={`gift-dropdown-arrow ${profileOpen ? "arrow-open" : ""}`} >
                    ⌄
                  </span>
                </button>
                {profileOpen && (
                  <div className="gift-profile-dropdown">
                    <div className="profile-dropdown-top">
                      <div className="profile-avatar">
                        <UserIcon />
                      </div>
                      <div className="profile-user-info">
                        <strong>
                          {customer.name || "Customer"}
                        </strong>
                        <span>
                          {customer.email}
                        </span>
                      </div>
                    </div>
                    <div className="profile-dropdown-divider" />
                    <button type="button" className="gift-logout-btn" onClick={handleLogout} disabled={logoutLoading} >
                      <span className="logout-icon">
                        ↪
                      </span>
                      <span>
                        {logoutLoading ? "Logging out..." : "Logout"}
                      </span>
                      {!logoutLoading && (
                        <span className="logout-arrow">
                          →
                        </span>
                      )}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a href="/login" aria-label="Profile" className="gift-profile-link">
                <UserIcon />
              </a>
            )}
          </div>
          <a href="/cart" className="gift-cart" aria-label="Cart">
            <CartIcon />
            <span>0</span>
          </a>
        </div>
      </header>
      <section className="gift-heading">
        <div className="heading-gift-icon">
          <svg viewBox="0 0 40 40" aria-hidden="true">
            <path d="M6 17h28v18H6zM4 12h32v6H4z" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M18 12h4v23h-4z" fill="currentColor" />
            <path d="M20 12C6 12 9 3 15 4c4 0 5 5 5 8M20 12c14 0 11-9 5-8-4 0-5 5-5 8" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </div>
        <div className="heading-small">
          <span />
          <h3>Build Your Own</h3>
          <span />
        </div>
        <h1>Gift Box</h1>
        <p>
          Choose your perfect gift box to get started.
        </p>
        <div className="heading-heart">
          <span />
          ♥
          <span />
        </div>
      </section>
      <section className="gift-box-grid">
        {giftBoxes.map((box) => (
          <article key={box.id} className={`gift-card ${
            box.popular ? "popular-card" : ""
          } ${
            selectedBox?.id === box.id ? "selected-card" : ""
          }`}>
            {box.popular && (
              <div className="popular-badge">
                <span className="crown">
                  ♛
                </span>
                <span>
                  Most<br /> Popular
                </span>
              </div>
            )}
            <div className="gift-image-wrap">
              <img src={box.image} alt={box.name} className="gift-box-image" />
            </div>
            <h2>{box.name}</h2>
            <div className="product-count">
              {box.products} Products
            </div>
            <div className="gift-price">
              ₹{box.price.toLocaleString("en-IN")}
            </div>
            <button type="button" className="choose-box-btn" onClick={() => handleSelectBox(box)} >
              {selectedBox?.id === box.id ? "Selected" : "Choose This Box"}
              <span>→</span>
            </button>
          </article>
        ))}
      </section>
      {selectedBox && !preparingGift && (
        <section className="gift-weight-section">
          <h2>Choose Your Gift Weight</h2>
          <p>
            {selectedBox.name} - Select your preferred weight
          </p>
          <div className="gift-weight-options">
            {weightOptions.map((weight) => (
              <button key={weight} type="button" className={`gift-weight-btn ${
                selectedWeight === weight ? "active-weight" : ""
              }`} onClick={() => handleSelectWeight(weight)} >
                {weight}
              </button>
            ))}
          </div>
          {selectedWeight && (
            <button type="button" className="prepare-gift-btn" onClick={handlePrepareGift} >
              Prepare Your Gift →
            </button>
          )}
        </section>
      )}
      {preparingGift && (
        <div className="gift-preparing-overlay">
          <div className="gift-preparing-content">
            <div className="preparing-gift-animation">
              🎁
            </div>
            <h2>Preparing Your Gift...</h2>
            <p>
              Your {selectedBox?.name} is getting ready!
            </p>
            <div className="preparing-progress">
              <span />
            </div>
          </div>
        </div>
      )}
      <footer className="gift-footer">
        <span className="footer-line" />
        <span className="footer-gift">
          ♔
        </span>
        <span className="footer-line" />
        <p>
          Thoughtful Gifts. Lasting Happiness.
        </p>
      </footer>
    </main>
  );
}