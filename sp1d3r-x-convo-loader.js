#!/usr/bin/env node
/**
 * SP1D3R-X-CONVO-LOAD3R v3.0 - Professional WhatsApp Bulk Messenger
 * Authorized Pentesting Tool for Cybersecurity Professionals
 * Multi-Device API | Pairing Code | Advanced Features
 */

const { default: makeWASocket, DisconnectReason, useMultiFileAuthState } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal');
const chalk = require('chalk');
const inquirer = require('inquirer');
const ora = require('ora');
const fs = require('fs-extra');
const path = require('path');
const pLimit = require('p-limit');

class SP1D3RXConvoLoader {
    constructor() {
        this.sock = null;
        this.authState = null;
        this.isConnected = false;
        this.config = {
            phone: '923000000000',
            sessionDir: './session',
            maxConcurrent: 5,
            rateLimit: 1000
        };
        this.stats = { sent: 0, failed: 0, total: 0 };
    }

    async init() {
        console.clear();
        this.banner();
        await fs.ensureDir(this.config.sessionDir);
        
        const { action } = await inquirer.prompt([{
            type: 'list',
            name: 'action',
            message: chalk.cyan('🎯 Select operation:'),
            choices: [
                '🔗 Connect/Pair Device',
                '💥 Bulk Message Attack',
                '📊 Campaign Manager (TXT/CSV)',
                '👥 Group Flooder',
                '📈 Stats & Reports',
                '⚙️  Advanced Config',
                '❌ Exit'
            ]
        }]);

        switch(action) {
            case '🔗 Connect/Pair Device': await this.connect(); break;
            case '💥 Bulk Message Attack': await this.bulkAttack(); break;
            case '📊 Campaign Manager (TXT/CSV)': await this.campaignManager(); break;
            case '👥 Group Flooder': await this.groupFlooder(); break;
            case '📈 Stats & Reports': await this.showStats(); break;
            case '⚙️  Advanced Config': await this.configMenu(); break;
            default: process.exit(0);
        }
    }

    banner() {
        console.log(chalk.green.bold(`
╔══════════════════════════════════════════════════════╗
║    ${chalk.red.bold('SP1D3R-X-CONVO-LOAD3R')} v3.0 - PRO EDITION     ║
║          WhatsApp Bulk Pentest Framework             ║
╠══════════════════════════════════════════════════════╣
║  ${chalk.yellow('👤 Authorized Device:')} ${this.config.phone}             ║
║  ${chalk.blue('📊 Messages Sent:')} ${this.stats.sent}                   ║
║  ${chalk.red('❌ Failed:')} ${this.stats.failed}                        ║
╚══════════════════════════════════════════════════════╝
        `));
    }

    async connect() {
        const spinner = ora('🔄 Initializing WhatsApp Multi-Device...').start();
        
        try {
            this.authState = await useMultiFileAuthState(this.config.sessionDir);
            
            this.sock = makeWASocket({
                auth: this.authState,
                printQRInTerminal: true,
                generateHighQualityLinkPreview: false,
                logger: { level: 'silent' },
                defaultQueryTimeoutMs: 60000
            });

            this.sock.ev.on('creds.update', this.authState.saveCreds);
            this.sock.ev.on('connection.update', async (update) => {
                const { connection, lastDisconnect } = update;
                
                if (connection === 'close') {
                    const shouldReconnect = (lastDisconnect?.error instanceof Boom)?.output?.statusCode !== DisconnectReason.loggedOut;
                    spinner.fail(chalk.red('❌ Disconnected'));
                    if (shouldReconnect) {
                        spinner.start('🔄 Reconnecting...');
                        await this.connect();
                    }
                } else if (connection === 'open') {
                    spinner.succeed(chalk.green('✅ Connected & Paired!'));
                    this.isConnected = true;
                    console.log(chalk.blue('💾 Session saved. Restarting will auto-connect.'));
                    await this.sleep(2000);
                    await this.init();
                }
            });

            spinner.succeed(chalk.green('📱 QR Code displayed. Scan with WhatsApp > Linked Devices'));
        } catch (error) {
            spinner.fail(chalk.red(`❌ Connection failed: ${error.message}`));
            await this.sleep(3000);
            await this.init();
        }
    }

    async bulkAttack() {
        if (!this.isConnected) {
            console.log(chalk.red('❌ Not connected. Run "Connect" first.'));
            return this.init();
        }

        const answers = await inquirer.prompt([
            { name: 'target', message: '🎯 Target Number (923xxxxxxxxx):' },
            { name: 'file', message: '📄 Messages file:' },
            { name: 'delay', message: '⏱️ Delay (ms):', default: '2000' },
            { name: 'threads', message: '🔥 Concurrent threads:', default: '3' }
        ]);

        await this.executeCampaign(answers.target, answers.file, parseInt(answers.delay), parseInt(answers.threads));
    }

    async campaignManager() {
        // Advanced CSV/TXT campaign loader with scheduling
        console.log(chalk.yellow('📊 Campaign Manager - Coming in v3.1'));
        await this.sleep(1000);
        await this.init();
    }

    async groupFlooder() {
        const { groupId, message, count } = await inquirer.prompt([
            { name: 'groupId', message: '👥 Group JID (or @g.us):' },
            { name: 'message', message: '💬 Flood message:' },
            { name: 'count', message: '🔥 Message count:', default: '100' }
        ]);

        const spinner = ora('🚀 Group flooding...').start();
        for (let i = 0; i < parseInt(count); i++) {
            try {
                await this.sock.sendMessage(groupId.includes('@') ? groupId : `${groupId}@g.us`, { text: message });
                spinner.text = `Sent ${i + 1}/${count}`;
                await this.sleep(1500);
            } catch (e) {
                spinner.fail(chalk.red(`Failed at ${i + 1}: ${e.message}`));
                break;
            }
        }
        spinner.succeed(chalk.green(`✅ Flood complete: ${count} messages`));
        await this.sleep(2000);
        await this.init();
    }

    async executeCampaign(target, filePath, delay, threads) {
        const spinner = ora('📤 Loading campaign...').start();
        
        if (!await fs.pathExists(filePath)) {
            spinner.fail(chalk.red('❌ File not found'));
            return this.init();
        }

        const messages = (await fs.readFile(filePath, 'utf8'))
            .split('\n')
            .map(line => line.trim())
            .filter(Boolean);

        this.stats.total = messages.length;
        spinner.succeed(chalk.green(`📊 Loaded ${messages.length} messages`));

        const limit = pLimit(threads);
        const promises = messages.map((msg, index) => 
            limit(() => this.sendMessageWithDelay(target, msg, delay, index))
        );

        spinner.start('💥 Executing bulk attack...');
        const results = await Promise.allSettled(promises);
        
        results.forEach((result, i) => {
            if (result.status === 'fulfilled') {
                this.stats.sent++;
            } else {
                this.stats.failed++;
            }
        });

        spinner.succeed(chalk.green(`✅ Campaign complete: ${this.stats.sent} sent, ${this.stats.failed} failed`));
        await this.sleep(3000);
        await this.init();
    }

    async sendMessageWithDelay(target, message, delay, index) {
        const jid = `${target.replace(/[^0-9]/g, '')}@s.whatsapp.net`;
        await this.sock.sendMessage(jid, { text: `[${index + 1}] ${message}` });
        await this.sleep(delay);
    }

    async showStats() {
        console.log(chalk.blue.bold(`
📈 PENTEST STATISTICS
━━━━━━━━━━━━━━━━━━━━
📱 Device: ${this.config.phone}
📤 Total Sent: ${this.stats.sent}
❌ Total Failed: ${this.stats.failed}
📊 Success Rate: ${((this.stats.sent / (this.stats.sent + this.stats.failed)) * 100).toFixed(1)}%
📁 Session: ${this.config.sessionDir}
        `));
        await this.sleep(5000);
        await this.init();
    }

    async configMenu() {
        const { phone } = await inquirer.prompt({
            name: 'phone',
            message: `Current: ${this.config.phone}\nNew phone number:`,
            default: this.config.phone
        });
        this.config.phone = phone;
        console.log(chalk.green('✅ Config updated'));
        await this.sleep(2000);
        await this.init();
    }

    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 🚀 Launch Professional Edition
const loader = new SP1D3RXConvoLoader();
loader.init().catch(console.error);
