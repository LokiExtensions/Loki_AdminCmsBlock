#!/bin/bash
# Runs in the Magento root during CI setup, where earlier steps run as root
set -euo pipefail

mkdir -p pub/media/wysiwyg

if [ "$(id -u)" -eq 0 ]; then
  chown -R www-data:www-data pub/media
fi
