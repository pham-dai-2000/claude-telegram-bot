#!/usr/bin/env bash
set -euo pipefail
HOME=/opt/data node /opt/data/scripts/zalo_anh_khoi_listen.mjs "${1:-50}"
