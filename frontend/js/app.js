document.addEventListener('alpine:init', () => {
    Alpine.data('laundryApp', () => ({
        // Auth State
        isLoggedIn: false,
        currentUser: null,
        token: null,
        
        isLoggingIn: false,
        isMobileMenuOpen: false,
        loginForm: {
            username: '',
            password: ''
        },

        activeTab: 'dashboard',
        apiStatus: 'pending',
        apiMessage: '',
        isLoading: true,
        
        // Shift State
        currentShift: null,
        isOpenShiftModalOpen: false,
        isCloseShiftModalOpen: false,
        isSubmittingShift: false,
        shiftForm: {
            startingCash: 0,
            endingCash: 0
        },

        customers: [],
        services: [],
        orders: [],
        expenses: [],
        isLoadingOrders: false,
        
        stats: {
            total: 0,
            processing: 0,
            completed: 0
        },

        // Report Stats & Filters
        reportStartDate: '',
        reportEndDate: '',
        reportStats: {
            revenue: 0,
            receivables: 0,
            expenses: 0,
            netProfit: 0
        },
        
        // New Order Form state
        isSubmitting: false,
        orderForm: {
            customerId: '',
            serviceId: '',
            quantity: '',
            notes: '',
            totalPrice: 0
        },

        // Update Modal state
        isModalOpen: false,
        selectedOrder: null,
        isSubmittingStatus: false,
        statusForm: {
            status: '',
            payment_status: '',
            payment_method: 'Tunai',
            amount_tendered: '',
            change_amount: 0
        },

        // New Customer Modal state
        isCustomerModalOpen: false,
        isSubmittingCustomer: false,
        customerForm: {
            name: '',
            phone: '',
            address: ''
        },

        // Service Modal state
        isServiceModalOpen: false,
        isSubmittingService: false,
        serviceForm: {
            id: null,
            name: '',
            unit: 'kg',
            price: ''
        },
        
        // Expense Modal state
        isExpenseModalOpen: false,
        isSubmittingExpense: false,
        expenseForm: {
            description: '',
            amount: ''
        },
        
        async init() {
            // Check for existing token
            const storedToken = localStorage.getItem('laundryToken');
            const storedUser = localStorage.getItem('laundryUser');
            
            if (storedToken && storedUser) {
                this.token = storedToken;
                this.currentUser = JSON.parse(storedUser);
                this.isLoggedIn = true;
                this.initializeApp();
            }
        },

        async login() {
            if (!this.loginForm.username || !this.loginForm.password) return;
            
            this.isLoggingIn = true;
            try {
                const response = await fetch('/api/auth/login', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(this.loginForm)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    this.token = data.data.token;
                    this.currentUser = data.data.user;
                    
                    localStorage.setItem('laundryToken', this.token);
                    localStorage.setItem('laundryUser', JSON.stringify(this.currentUser));
                    
                    this.isLoggedIn = true;
                    this.loginForm.password = ''; // clear password
                    
                    this.initializeApp();
                    
                    Swal.fire({
                        title: 'Berhasil Masuk!',
                        text: `Selamat datang kembali, ${this.currentUser.username}`,
                        icon: 'success',
                        timer: 1500,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire('Login Gagal', data.message || 'Username atau password salah', 'error');
                }
            } catch (e) {
                console.error("Login Error:", e);
                Swal.fire('Error', 'Gagal menghubungi server.', 'error');
            } finally {
                this.isLoggingIn = false;
            }
        },

        logout() {
            if (this.currentShift) {
                Swal.fire({
                    title: 'Peringatan!',
                    text: 'Anda memiliki shift kasir yang masih terbuka. Harap tutup shift terlebih dahulu sebelum keluar.',
                    icon: 'warning'
                });
                return;
            }

            this.isLoggedIn = false;
            this.token = null;
            this.currentUser = null;
            this.currentShift = null;
            localStorage.removeItem('laundryToken');
            localStorage.removeItem('laundryUser');
            
            // Clear app data
            this.orders = [];
            this.customers = [];
            this.services = [];
            this.expenses = [];
            this.activeTab = 'dashboard';
        },

        // --- App Functions ---
        
        async initializeApp() {
            await this.checkBackendConnection();
            if (this.apiStatus === 'connected') {
                await this.checkShiftStatus();
                this.fetchCustomers();
                this.fetchServices();
                this.fetchOrders();
                this.fetchExpenses();
            }
        },
        
        getAuthHeaders() {
            return {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${this.token}`
            };
        },

        async checkBackendConnection() {
            try {
                this.isLoading = true;
                const response = await fetch('/api/health');
                
                if (response.ok) {
                    const data = await response.json();
                    this.apiStatus = 'connected';
                    this.apiMessage = data.message;
                } else {
                    this.apiStatus = 'error';
                }
            } catch (error) {
                console.error("Connection Error:", error);
                this.apiStatus = 'error';
            } finally {
                this.isLoading = false;
            }
        },
        
        async fetchCustomers() {
            try {
                const response = await fetch('/api/customers/', { headers: this.getAuthHeaders() });
                if (response.ok) {
                    const res = await response.json();
                    this.customers = res.data;
                }
            } catch (e) {
                console.error("Failed to fetch customers", e);
            }
        },
        
        async fetchServices() {
            try {
                const response = await fetch('/api/services/', { headers: this.getAuthHeaders() });
                if (response.ok) {
                    const res = await response.json();
                    this.services = res.data;
                }
            } catch (e) {
                console.error("Failed to fetch services", e);
            }
        },
        
        async fetchOrders() {
            try {
                this.isLoadingOrders = true;
                const response = await fetch('/api/orders/', { headers: this.getAuthHeaders() });
                if (response.ok) {
                    const res = await response.json();
                    this.orders = res.data;
                    this.calculateStats();
                }
            } catch (e) {
                console.error("Failed to fetch orders", e);
            } finally {
                this.isLoadingOrders = false;
            }
        },
        
        calculateStats() {
            // Dashboard operational stats (all time or active logic)
            this.stats.total = this.orders.length;
            this.stats.completed = this.orders.filter(o => o.status === 'Selesai').length;
            this.stats.processing = this.stats.total - this.stats.completed;
            
            // Financial Report stats (with Date Filters)
            let filteredOrders = this.orders;
            
            if (this.reportStartDate) {
                const start = new Date(this.reportStartDate);
                start.setHours(0,0,0,0);
                filteredOrders = filteredOrders.filter(o => new Date(o.created_at) >= start);
            }
            if (this.reportEndDate) {
                const end = new Date(this.reportEndDate);
                end.setHours(23,59,59,999);
                filteredOrders = filteredOrders.filter(o => new Date(o.created_at) <= end);
            }

            this.reportStats.revenue = filteredOrders
                .filter(o => o.payment_status === 'Lunas')
                .reduce((sum, order) => sum + order.total_price, 0);
                
            this.reportStats.receivables = filteredOrders
                .filter(o => o.payment_status !== 'Lunas')
                .reduce((sum, order) => sum + order.total_price, 0);
                
            // Expenses filtering
            let filteredExpenses = this.expenses;
            if (this.reportStartDate) {
                const start = new Date(this.reportStartDate);
                start.setHours(0,0,0,0);
                filteredExpenses = filteredExpenses.filter(e => new Date(e.date) >= start);
            }
            if (this.reportEndDate) {
                const end = new Date(this.reportEndDate);
                end.setHours(23,59,59,999);
                filteredExpenses = filteredExpenses.filter(e => new Date(e.date) <= end);
            }
            
            this.reportStats.expenses = filteredExpenses.reduce((sum, exp) => sum + exp.amount, 0);
            this.reportStats.netProfit = this.reportStats.revenue - this.reportStats.expenses;
        },
        
        resetReportDates() {
            this.reportStartDate = '';
            this.reportEndDate = '';
            this.calculateStats();
        },
        
        calculateTotal() {
            if (!this.orderForm.serviceId || !this.orderForm.quantity || this.orderForm.serviceId === 'new') {
                this.orderForm.totalPrice = 0;
                return;
            }
            
            const selectedService = this.services.find(s => s.id == this.orderForm.serviceId);
            if (selectedService) {
                this.orderForm.totalPrice = selectedService.price * this.orderForm.quantity;
            }
        },

        handleCustomerSelect() {
            if (this.orderForm.customerId === 'new') {
                this.orderForm.customerId = '';
                this.openCustomerModal();
            }
        },

        handleServiceSelect() {
            if (this.orderForm.serviceId === 'new') {
                this.orderForm.serviceId = '';
                this.openServiceModal();
            } else {
                this.calculateTotal();
            }
        },
        
        async submitOrder() {
            if (!this.orderForm.customerId || !this.orderForm.serviceId || !this.orderForm.quantity) {
                Swal.fire('Error', 'Harap isi semua kolom formulir!', 'error');
                return;
            }
            
            this.isSubmitting = true;
            
            try {
                const payload = {
                    customer_id: this.orderForm.customerId,
                    user_id: this.currentUser.id, // Use logged in user
                    notes: this.orderForm.notes,
                    items: [
                        {
                            service_id: this.orderForm.serviceId,
                            quantity: parseFloat(this.orderForm.quantity)
                        }
                    ]
                };
                
                const response = await fetch('/api/orders/', {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(payload)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    Swal.fire({
                        title: 'Berhasil!',
                        text: `Pesanan telah disimpan dengan nomor resi: ${data.data.receipt_number}`,
                        icon: 'success',
                        confirmButtonText: 'Tutup'
                    });
                    
                    this.orderForm.customerId = '';
                    this.orderForm.serviceId = '';
                    this.orderForm.quantity = '';
                    this.orderForm.notes = '';
                    this.orderForm.totalPrice = 0;
                    this.activeTab = 'dashboard';
                    
                    this.fetchOrders();
                } else {
                    Swal.fire('Gagal Menyimpan', data.message || 'Terjadi kesalahan pada server', 'error');
                }
            } catch (e) {
                console.error("Submit Error:", e);
                Swal.fire('Error', 'Gagal menghubungi server.', 'error');
            } finally {
                this.isSubmitting = false;
            }
        },

        // Order Status Update Modal Functions
        openUpdateModal(order) {
            this.selectedOrder = order;
            this.statusForm.status = order.status;
            this.statusForm.payment_status = order.payment_status;
            this.statusForm.payment_method = order.payment_method || 'Tunai';
            this.statusForm.amount_tendered = order.amount_tendered || '';
            this.statusForm.change_amount = order.change_amount || 0;
            this.isModalOpen = true;
        },

        closeUpdateModal() {
            this.isModalOpen = false;
            this.selectedOrder = null;
        },
        
        calculateChange() {
            if (this.selectedOrder && this.statusForm.amount_tendered) {
                this.statusForm.change_amount = this.statusForm.amount_tendered - this.selectedOrder.total_price;
            } else {
                this.statusForm.change_amount = 0;
            }
        },

        async submitStatusUpdate() {
            if (!this.selectedOrder) return;
            
            if (this.statusForm.payment_status === 'Lunas' && this.statusForm.payment_method === 'Tunai' && this.statusForm.change_amount < 0) {
                Swal.fire('Error', 'Uang yang diterima kurang dari total tagihan!', 'error');
                return;
            }

            this.isSubmittingStatus = true;
            
            try {
                const payload = {
                    status: this.statusForm.status,
                    payment_status: this.statusForm.payment_status
                };
                
                if (this.statusForm.payment_status === 'Lunas') {
                    payload.payment_method = this.statusForm.payment_method;
                    if (this.statusForm.payment_method === 'Tunai') {
                        payload.amount_tendered = parseFloat(this.statusForm.amount_tendered);
                        payload.change_amount = parseFloat(this.statusForm.change_amount);
                    }
                }
                
                const response = await fetch(`/api/orders/${this.selectedOrder.id}`, {
                    method: 'PATCH',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(payload)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    const orderIndex = this.orders.findIndex(o => o.id === this.selectedOrder.id);
                    if (orderIndex > -1) {
                        this.orders[orderIndex].status = payload.status;
                        this.orders[orderIndex].payment_status = payload.payment_status;
                        if (payload.payment_method) {
                            this.orders[orderIndex].payment_method = payload.payment_method;
                            this.orders[orderIndex].amount_tendered = payload.amount_tendered;
                            this.orders[orderIndex].change_amount = payload.change_amount;
                        }
                        this.calculateStats();
                    }
                    
                    this.closeUpdateModal();
                    
                    Swal.fire({
                        title: 'Tersimpan!',
                        text: 'Status pesanan berhasil diperbarui.',
                        icon: 'success',
                        timer: 1500,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire('Gagal', data.message || 'Terjadi kesalahan pada server', 'error');
                }
            } catch (e) {
                console.error("Update Error:", e);
                Swal.fire('Error', 'Gagal menghubungi server.', 'error');
            } finally {
                this.isSubmittingStatus = false;
            }
        },

        // Customer Modal Functions
        openCustomerModal() {
            this.customerForm.name = '';
            this.customerForm.phone = '';
            this.customerForm.address = '';
            this.isCustomerModalOpen = true;
        },

        closeCustomerModal() {
            this.isCustomerModalOpen = false;
        },

        async submitCustomer() {
            if (!this.customerForm.name) return;

            this.isSubmittingCustomer = true;
            
            try {
                const response = await fetch('/api/customers/', {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(this.customerForm)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    // Update local list
                    this.customers.push(data.data);
                    
                    if (this.activeTab === 'new-order') {
                        this.orderForm.customerId = data.data.id;
                    }
                    
                    this.closeCustomerModal();
                    
                    Swal.fire({
                        title: 'Berhasil!',
                        text: 'Pelanggan baru telah ditambahkan.',
                        icon: 'success',
                        timer: 1500,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire('Gagal', data.message || 'Terjadi kesalahan pada server', 'error');
                }
            } catch (e) {
                console.error("Submit Customer Error:", e);
                Swal.fire('Error', 'Gagal menghubungi server.', 'error');
            } finally {
                this.isSubmittingCustomer = false;
            }
        },

        // Service Modal Functions
        openServiceModal(service = null) {
            if (service) {
                this.serviceForm.id = service.id;
                this.serviceForm.name = service.name;
                this.serviceForm.unit = service.unit;
                this.serviceForm.price = service.price;
            } else {
                this.serviceForm.id = null;
                this.serviceForm.name = '';
                this.serviceForm.unit = 'kg';
                this.serviceForm.price = '';
            }
            this.isServiceModalOpen = true;
        },

        closeServiceModal() {
            this.isServiceModalOpen = false;
        },

        async submitService() {
            if (!this.serviceForm.name || !this.serviceForm.price) return;
            this.isSubmittingService = true;
            
            try {
                const isUpdate = this.serviceForm.id !== null;
                const url = isUpdate ? `/api/services/${this.serviceForm.id}` : '/api/services/';
                const method = isUpdate ? 'PATCH' : 'POST';
                
                const response = await fetch(url, {
                    method: method,
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(this.serviceForm)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    await this.fetchServices(); // Refresh list
                    
                    if (!isUpdate && this.activeTab === 'new-order' && data.data && data.data.id) {
                        this.orderForm.serviceId = data.data.id;
                        this.calculateTotal();
                    }
                    
                    this.closeServiceModal();
                    Swal.fire({
                        title: 'Berhasil!',
                        text: data.message,
                        icon: 'success',
                        timer: 1500,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire('Gagal', data.message || 'Terjadi kesalahan', 'error');
                }
            } catch (e) {
                console.error("Submit Service Error:", e);
                Swal.fire('Error', 'Gagal menghubungi server.', 'error');
            } finally {
                this.isSubmittingService = false;
            }
        },

        async deleteService(id) {
            const result = await Swal.fire({
                title: 'Hapus Layanan?',
                text: "Anda tidak dapat mengembalikan data yang dihapus!",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Ya, Hapus!',
                cancelButtonText: 'Batal'
            });

            if (result.isConfirmed) {
                try {
                    const response = await fetch(`/api/services/${id}`, {
                        method: 'DELETE',
                        headers: this.getAuthHeaders()
                    });
                    
                    if (response.ok) {
                        this.fetchServices();
                        Swal.fire('Terhapus!', 'Layanan berhasil dihapus.', 'success');
                    } else {
                        const data = await response.json();
                        Swal.fire('Gagal', data.message, 'error');
                    }
                } catch (e) {
                    console.error("Delete Error:", e);
                    Swal.fire('Error', 'Gagal menghubungi server.', 'error');
                }
            }
        },

        // --- Expense Functions ---
        async fetchExpenses() {
            try {
                const response = await fetch('/api/expenses/', { headers: this.getAuthHeaders() });
                if (response.ok) {
                    const res = await response.json();
                    this.expenses = res.data;
                    this.calculateStats(); // Recalculate profit
                }
            } catch (e) {
                console.error("Failed to fetch expenses", e);
            }
        },

        openExpenseModal() {
            this.expenseForm.description = '';
            this.expenseForm.amount = '';
            this.isExpenseModalOpen = true;
        },

        closeExpenseModal() {
            this.isExpenseModalOpen = false;
        },

        async submitExpense() {
            if (!this.expenseForm.description || !this.expenseForm.amount) return;
            this.isSubmittingExpense = true;
            
            try {
                const payload = {
                    description: this.expenseForm.description,
                    amount: parseFloat(this.expenseForm.amount),
                    user_id: this.currentUser.id
                };
                
                const response = await fetch('/api/expenses/', {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify(payload)
                });
                
                const data = await response.json();
                
                if (response.ok) {
                    this.fetchExpenses();
                    this.closeExpenseModal();
                    Swal.fire({
                        title: 'Berhasil!',
                        text: 'Pengeluaran berhasil dicatat.',
                        icon: 'success',
                        timer: 1500,
                        showConfirmButton: false
                    });
                } else {
                    Swal.fire('Gagal', data.message || 'Terjadi kesalahan', 'error');
                }
            } catch (e) {
                console.error("Submit Expense Error:", e);
                Swal.fire('Error', 'Gagal menghubungi server.', 'error');
            } finally {
                this.isSubmittingExpense = false;
            }
        },

        async deleteExpense(id) {
            const result = await Swal.fire({
                title: 'Hapus Catatan?',
                text: "Anda yakin ingin menghapus catatan pengeluaran ini?",
                icon: 'warning',
                showCancelButton: true,
                confirmButtonColor: '#ef4444',
                cancelButtonColor: '#64748b',
                confirmButtonText: 'Ya, Hapus!'
            });

            if (result.isConfirmed) {
                try {
                    const response = await fetch(`/api/expenses/${id}`, {
                        method: 'DELETE',
                        headers: this.getAuthHeaders()
                    });
                    
                    if (response.ok) {
                        this.fetchExpenses();
                        Swal.fire('Terhapus!', 'Catatan dihapus.', 'success');
                    } else {
                        const data = await response.json();
                        Swal.fire('Gagal', data.message, 'error');
                    }
                } catch (e) {
                    console.error("Delete Expense Error:", e);
                    Swal.fire('Error', 'Gagal menghubungi server.', 'error');
                }
            }
        },

        // Phase 2 Functions: Receipt & WA
        printReceipt(order) {
            // Populate the template
            document.getElementById('print-resi').textContent = order.receipt_number;
            document.getElementById('print-date').textContent = new Date(order.created_at).toLocaleDateString('id-ID');
            document.getElementById('print-customer').textContent = order.customer_name;
            
            // Populate items (assuming 1 item for MVP based on our backend)
            // Ideally we iterate, but we only have total_price at the order level right now
            const itemsHtml = `
                <tr>
                    <td>Layanan Laundry</td>
                    <td style="text-align: right;">${order.total_price.toLocaleString('id-ID')}</td>
                </tr>
            `;
            document.getElementById('print-items').innerHTML = itemsHtml;
            
            document.getElementById('print-total').textContent = order.total_price.toLocaleString('id-ID');
            document.getElementById('print-method').textContent = order.payment_method || 'Tunai';
            
            if (order.payment_status === 'Lunas' && order.payment_method === 'Tunai' && order.amount_tendered) {
                document.getElementById('print-cash-details').style.display = 'block';
                document.getElementById('print-tendered').textContent = order.amount_tendered.toLocaleString('id-ID');
                document.getElementById('print-change').textContent = (order.change_amount || 0).toLocaleString('id-ID');
            } else {
                document.getElementById('print-cash-details').style.display = 'none';
            }
            
            document.getElementById('print-status').textContent = order.payment_status.toUpperCase();
            
            // Trigger print (browser handles hiding app via @media print)
            window.print();
        },
        
        sendWhatsApp(order) {
            // Get customer phone number from the customers list
            const customer = this.customers.find(c => c.name === order.customer_name);
            let phone = customer ? customer.phone : '';
            
            if (!phone) {
                Swal.fire('Info', 'Nomor telepon pelanggan tidak ditemukan.', 'info');
                return;
            }

            // Format Indonesian number (replace leading 0 with 62)
            if (phone.startsWith('0')) {
                phone = '62' + phone.substring(1);
            }
            
            const text = `Halo Kak ${order.customer_name}, cucian Anda dengan nomor resi *${order.receipt_number}* sudah ${order.status.toLowerCase()}! Total tagihan: Rp ${order.total_price.toLocaleString('id-ID')}. Terima kasih telah menggunakan jasa Wash & Go!`;
            
            const encodedText = encodeURIComponent(text);
            const waUrl = `https://wa.me/${phone}?text=${encodedText}`;
            
            // Open in new tab
            window.open(waUrl, '_blank');
        },

        // Phase 3 Functions: Shift Management
        async checkShiftStatus() {
            if (!this.currentUser) return;
            try {
                const response = await fetch(`/api/shifts/current/${this.currentUser.id}`, {
                    headers: this.getAuthHeaders()
                });
                if (response.ok) {
                    const data = await response.json();
                    this.currentShift = data.data;
                    this.isOpenShiftModalOpen = false;
                } else {
                    this.currentShift = null;
                    // Force open shift modal if not admin (or force everyone)
                    this.isOpenShiftModalOpen = true;
                }
            } catch (e) {
                console.error("Shift Check Error", e);
            }
        },

        async submitOpenShift() {
            this.isSubmittingShift = true;
            try {
                const response = await fetch('/api/shifts/open', {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify({
                        user_id: this.currentUser.id,
                        starting_cash: this.shiftForm.startingCash
                    })
                });
                const data = await response.json();
                if (response.ok) {
                    this.currentShift = data.data;
                    this.isOpenShiftModalOpen = false;
                    Swal.fire('Selamat Bekerja!', 'Shift Anda telah dimulai.', 'success');
                } else {
                    Swal.fire('Gagal', data.message, 'error');
                }
            } catch (e) {
                Swal.fire('Error', 'Gagal menghubungi server', 'error');
            } finally {
                this.isSubmittingShift = false;
            }
        },

        async submitCloseShift() {
            this.isSubmittingShift = true;
            try {
                const response = await fetch('/api/shifts/close', {
                    method: 'POST',
                    headers: this.getAuthHeaders(),
                    body: JSON.stringify({
                        shift_id: this.currentShift.id,
                        ending_cash: this.shiftForm.endingCash
                    })
                });
                const data = await response.json();
                if (response.ok) {
                    this.currentShift = null;
                    this.isCloseShiftModalOpen = false;
                    
                    await Swal.fire({
                        title: 'Shift Ditutup!',
                        text: 'Terima kasih atas kerja keras Anda hari ini.',
                        icon: 'success'
                    });
                    
                    // Force logout after closing shift
                    this.isLoggedIn = false;
                    this.token = null;
                    this.currentUser = null;
                    localStorage.removeItem('laundryToken');
                    localStorage.removeItem('laundryUser');
                } else {
                    Swal.fire('Gagal', data.message, 'error');
                }
            } catch (e) {
                Swal.fire('Error', 'Gagal menghubungi server', 'error');
            } finally {
                this.isSubmittingShift = false;
            }
        }
    }));
});
