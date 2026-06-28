---
name: remote-filesystem-integration
description: Connect user-owned local folders to a Hermes process running on another host, container, or gateway machine.
platforms: [linux, macos, windows]
created_by: agent
---

# Remote Filesystem Integration

Use this skill when a user wants Hermes to read or write a folder path from their laptop/desktop/phone, but Hermes may be running elsewhere: a Linux server, Docker/container backend, SSH backend, cloud VM, or messaging gateway host.

## Core rule

Hermes file tools operate in the filesystem visible to the active Hermes execution environment, not the user's chat device. A path like `/Users/name/...` is directly usable only if Hermes itself is running on that macOS machine or that path has been mounted into the Hermes host.

## Verification workflow

1. Identify the path the user wants Hermes to access.
2. Check whether the path exists from Hermes's perspective before configuring anything.
3. If it does not exist, explain the execution boundary briefly and offer connection options.
4. Configure environment variables or app settings only after a Hermes-visible path exists.
5. Verify the integration by listing files or reading a harmless file from that path.

## Connection options

| Option | Use when | Notes |
|---|---|---|
| Run Hermes on the source machine | User wants direct local access and can keep that machine online | Simplest for paths like `/Users/...` on macOS |
| Mount the folder into the Hermes host | User wants server-hosted Hermes to access the live folder | SSHFS, SMB, NFS, or Tailscale + SSHFS |
| Sync/copy the folder to the Hermes host | User wants stable 24/7 gateway behavior | Syncthing, Git, rclone/cloud drive, rsync/scp |

## Obsidian vault pattern

For Obsidian, only set `OBSIDIAN_VAULT_PATH` after the vault path exists from Hermes's perspective. If the user gives a Mac path such as `/Users/macbook/Workspace/Brain`, but Hermes is running on Linux, recommend one of:

- install/run Hermes on the Mac;
- mount the Mac vault into the Linux host;
- sync the vault to a Linux path such as `/opt/data/<vault-name>`.

Then verify by finding `*.md` notes or reading a known safe note before saying the vault is connected.

## Pitfalls

- Do not say "Hermes cannot read local files" globally; it can read local files on the machine where it runs.
- Do not record a missing path as a durable failure; the fix is to run, mount, or sync so the path becomes visible.
- Do not write config pointing to a path that only exists on the user's laptop when the active Hermes process is on a server.
