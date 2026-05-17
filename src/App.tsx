import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import './App.css';

// Initialize Supabase Client
const SUPABASE_URL = "https://dparlppdwhdpzpmpbhdn.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_lX7RFsxWMquTUWpR7QqrSw_UZJIJ2CM";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const App: React.FC = () => {
  // States for Loading Screen
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [loadingText, setLoadingText] = useState<string>("BOOTING SYSTEM...");

  // Check local storage on initial load
  const [isSubmitted, setIsSubmitted] = useState<boolean>(() => {
    return localStorage.getItem('munki_wl_submitted') === 'true';
  });

  // Form states
  const [isXConnected, setIsXConnected] = useState<boolean>(false);
  const [xUsername, setXUsername] = useState<string | null>(null);
  
  const [quests, setQuests] = useState({
    follow: false,
    likeRT: false,
    tweet: false,
  });
  
  const [walletAddress, setWalletAddress] = useState<string>('');

  const isAllQuestsDone = quests.follow && quests.likeRT && quests.tweet;

  // 1. Loading Screen Effect
  useEffect(() => {
    let currentProgress = 0;
    const interval = setInterval(() => {
      currentProgress += Math.floor(Math.random() * 15) + 5; 
      if (currentProgress > 100) currentProgress = 100;
      
      setLoadingProgress(currentProgress);

      if (currentProgress < 30) setLoadingText("BOOTING SYSTEM...");
      else if (currentProgress < 60) setLoadingText("FEEDING BANANAS...");
      else if (currentProgress < 90) setLoadingText("CONNECTING TO BLOCKCHAIN...");
      else setLoadingText("READY!");

      if (currentProgress === 100) {
        clearInterval(interval);
        setTimeout(() => {
          setIsLoading(false);
        }, 800); 
      }
    }, 200); 

    return () => clearInterval(interval);
  }, []);

  // 2. Auth State Effect (Checks if user successfully logged in via X OAuth)
  useEffect(() => {
    const checkUserSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      
      if (session?.user) {
        setIsXConnected(true);
        // Extract Twitter username from metadata provided by Supabase OAuth
        const username = session.user.user_metadata.user_name || session.user.user_metadata.full_name;
        setXUsername(username);
      }
    };

    checkUserSession();
  }, []);

  // ---------------------------------------------
  // HANDLERS
  // ---------------------------------------------

  // Real X (Twitter) Connection using Supabase OAuth
  const handleConnectX = async (e: React.MouseEvent<HTMLButtonElement>): Promise<void> => {
    e.preventDefault();
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'x', 
      options: {
        redirectTo: window.location.origin, // Redirects back to your home page after successful login
      },
    });

    if (error) {
      alert(`AUTH ERROR: ${error.message}`);
    }
  };

  const handleQuestFollow = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    window.open('https://x.com/intent/follow?screen_name=MunkiOnchain', '_blank');
    setQuests(prev => ({ ...prev, follow: true }));
  };

  const handleQuestLikeRT = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    // Replace '123456789' with your actual pinned tweet ID
    window.open('https://x.com/intent/retweet?tweet_id=123456789', '_blank');
    setQuests(prev => ({ ...prev, likeRT: true }));
  };

  const handleQuestTweet = (e: React.MouseEvent<HTMLButtonElement>): void => {
    e.preventDefault();
    const text = encodeURIComponent("Submitted WL application for @MunkiOnchain join now!");
    window.open(`https://x.com/intent/tweet?text=${text}`, '_blank');
    setQuests(prev => ({ ...prev, tweet: true }));
  };

  // Submit Data directly to Supabase Database table
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    
    if (!isXConnected || !xUsername) {
      alert("ERROR: X NOT CONNECTED!");
      return;
    }
    if (!isAllQuestsDone) {
      alert("ERROR: COMPLETE ALL QUESTS FIRST!");
      return;
    }
    if (walletAddress.trim() === '') {
      alert("ERROR: WALLET ADDRESS EMPTY!");
      return;
    }

    // Insert to Supabase table
    const { error } = await supabase
      .from('munki_wl')
      .insert([
        { 
          x_username: xUsername, 
          wallet_address: walletAddress 
        }
      ]);

    if (error) {
      alert(`DATABASE ERROR: ${error.message}`);
      return;
    }
    
    // Save success state to Local Storage
    localStorage.setItem('munki_wl_submitted', 'true');
    setIsSubmitted(true);
  };

  // ---------------------------------------------
  // RENDER LOADING SCREEN
  // ---------------------------------------------
  if (isLoading) {
    return (
      <div className="app-wrapper">
        <div className="loading-container">
          <h1 className="blink-text">MUNKI OS v1.0</h1>
          <p className="loading-text">&gt; {loadingText}</p>
          
          <div className="loading-bar-border">
            <div 
              className="loading-bar-fill" 
              style={{ width: `${loadingProgress}%` }}
            ></div>
          </div>
          
          <p className="loading-percentage">{loadingProgress}%</p>
        </div>
      </div>
    );
  }

  // ---------------------------------------------
  // RENDER MAIN APP
  // ---------------------------------------------
  return (
    <div className="app-wrapper">
      <div className="console-container">
        <div className="screen">
          <h1>{isSubmitted ? "MISSION CLEARED" : "MUNKI WL QUEST"}</h1>
        </div>

        {isSubmitted ? (
          <div className="success-container">
            <h2 className="blink-text">CONGRATULATIONS!</h2>
            <p>YOU HAVE SECURED</p>
            <p className="highlight">WL SPOTS</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="controls-container">
            {!isXConnected ? (
              <button type="button" className="pixel-btn" onClick={handleConnectX}>
                CONNECT X
              </button>
            ) : (
              <div className="status-text" style={{ marginBottom: '15px', fontSize: '10px', color: '#ff9e00' }}>
                &gt; CONNECTED AS: @{xUsername}
              </div>
            )}

            {isXConnected && (
              <div className="quest-container">
                <button 
                  type="button" 
                  className={`pixel-btn quest-btn ${quests.follow ? 'connected' : ''}`}
                  onClick={handleQuestFollow}
                >
                  1. FOLLOW {quests.follow ? '✓' : ''}
                </button>

                <button 
                  type="button" 
                  className={`pixel-btn quest-btn ${quests.likeRT ? 'connected' : ''}`}
                  onClick={handleQuestLikeRT}
                >
                  2. LIKE & RT {quests.likeRT ? '✓' : ''}
                </button>

                <button 
                  type="button" 
                  className={`pixel-btn quest-btn ${quests.tweet ? 'connected' : ''}`}
                  onClick={handleQuestTweet}
                >
                  3. TWEET {quests.tweet ? '✓' : ''}
                </button>
              </div>
            )}

            {isAllQuestsDone && (
              <div className="wallet-section">
                <input 
                  type="text" 
                  className="pixel-input"
                  placeholder="0x... PASTE WALLET" 
                  value={walletAddress}
                  onChange={(e) => setWalletAddress(e.target.value)}
                />
                <button type="submit" className="pixel-btn submit">
                  SUBMIT WALLET
                </button>
              </div>
            )}
          </form>
        )}
      </div>

      <div className="footer-text">
        © 2026 MUNKI ALL RIGHTS RESERVED
      </div>
    </div>
  );
};

export default App;