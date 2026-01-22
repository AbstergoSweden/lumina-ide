# Lumina IDE Homebrew Cask
# 
# To use this cask:
# 1. Create your own tap repository (e.g., github.com/youruser/homebrew-lumina)
# 2. Copy this file to that repo's Casks/ directory
# 3. Update the version, sha256, and url for each release
# 4. Users install via: brew tap youruser/lumina && brew install --cask lumina-ide

cask "lumina-ide" do
  version "1.0.0"
  sha256 "REPLACE_WITH_SHA256_OF_DMG"
  
  # Update this URL to match your GitHub releases
  url "https://github.com/YOUR_GITHUB_USER/lumina-ide/releases/download/v#{version}/Lumina.IDE-#{version}-mac-universal.dmg"
  name "Lumina IDE"
  desc "Local-first, secure, AI-enhanced mini-IDE"
  homepage "https://github.com/YOUR_GITHUB_USER/lumina-ide"

  # Require macOS 11.0 or later
  depends_on macos: ">= :big_sur"

  app "Lumina IDE.app"

  # Cleanup on uninstall
  zap trash: [
    "~/Library/Application Support/Lumina IDE",
    "~/Library/Caches/com.lumina.ide",
    "~/Library/Preferences/com.lumina.ide.plist",
    "~/Library/Saved Application State/com.lumina.ide.savedState",
  ]
  
  caveats <<~EOS
    Lumina IDE stores your API keys securely using macOS Keychain.
    
    To configure AI providers:
    1. Open Lumina IDE
    2. Click the Settings icon (gear)
    3. Enter your API key for Gemini, OpenAI, or Venice
  EOS
end