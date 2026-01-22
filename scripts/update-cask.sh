#!/bin/bash
# Update Homebrew Cask for a new release
# Usage: ./scripts/update-cask.sh v1.0.0

set -e

VERSION=${1:-}
GITHUB_USER=${2:-YOUR_GITHUB_USER}
CASK_FILE="Casks/lumina-ide.rb"

if [ -z "$VERSION" ]; then
    echo "Usage: $0 <version> [github-user]"
    echo "Example: $0 v1.0.0 myuser"
    exit 1
fi

# Remove 'v' prefix if present
VERSION_NUM=${VERSION#v}

# Construct DMG URL
DMG_URL="https://github.com/${GITHUB_USER}/lumina-ide/releases/download/v${VERSION_NUM}/Lumina.IDE-${VERSION_NUM}-mac-universal.dmg"

echo "📥 Downloading DMG from: $DMG_URL"

# Download to temp file
TEMP_DMG=$(mktemp)
curl -L -o "$TEMP_DMG" "$DMG_URL"

# Calculate SHA256
SHA256=$(shasum -a 256 "$TEMP_DMG" | awk '{print $1}')
echo "🔐 SHA256: $SHA256"

# Clean up
rm "$TEMP_DMG"

# Update cask file
echo "📝 Updating $CASK_FILE..."

# Use sed to update version and sha256
if [[ "$OSTYPE" == "darwin"* ]]; then
    # macOS sed
    sed -i '' "s/version \".*\"/version \"${VERSION_NUM}\"/" "$CASK_FILE"
    sed -i '' "s/sha256 \".*\"/sha256 \"${SHA256}\"/" "$CASK_FILE"
else
    # GNU sed
    sed -i "s/version \".*\"/version \"${VERSION_NUM}\"/" "$CASK_FILE"
    sed -i "s/sha256 \".*\"/sha256 \"${SHA256}\"/" "$CASK_FILE"
fi

echo "✅ Cask updated!"
echo ""
echo "Next steps:"
echo "1. Review changes: git diff $CASK_FILE"
echo "2. Commit: git add $CASK_FILE && git commit -m 'Update cask to ${VERSION_NUM}'"
echo "3. Push to your tap repo"
