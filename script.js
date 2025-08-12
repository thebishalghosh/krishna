// Simple JavaScript for ISKCON Janmashtami Donation Page
document.addEventListener('DOMContentLoaded', function() {
    initializeDonationCalculator(); 
    // addSmoothScrolling();
    addFormValidation();
    addLoadingStates();
});

let sevaAmounts = {}; // Global object to track seva amounts
let razorpayResponse = null; // Store Razorpay response globally



function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function updateTotal() {
    const totalAmountElement = document.getElementById('totalAmount');
    const totalAmount = Object.values(sevaAmounts).reduce((sum, amount) => sum + amount, 0);
    totalAmountElement.textContent = `₹${formatNumber(totalAmount)}`;

}

function handleCustomAmountInput(e) {
    const seva = e.target.closest('.seva-option').querySelector('.amount-btn[data-amount="custom"]').dataset.seva;
    const customValue = parseInt(e.target.value) || 0;
    sevaAmounts[seva] = customValue;
    updateTotal();
}

function initializeDonationCalculator() {
    // Initialize sevaAmounts with all possible sevas
    sevaAmounts = {
        kalash: 0,
        makhan: 0,
        tulsi: 0,
        annadaan: 0,
        gau: 0,
        vastra: 0,
        naivedya: 0
    };

    const container = document.getElementById('donationForm');

    container.addEventListener('click', function(e) {
        if (e.target.classList.contains('amount-btn')) {
            const button = e.target;
            const seva = button.dataset.seva;
            const amount = button.dataset.amount;



            const sevaOption = button.closest('.seva-option');
            const allButtons = sevaOption.querySelectorAll('.amount-btn');

            // Remove active from all buttons in this seva
            allButtons.forEach(btn => btn.classList.remove('active'));

            // Add active to the clicked one
            button.classList.add('active');

            // Handle custom input
            const otherAmountInput = sevaOption.querySelector('.other-amount');

            if (amount === 'custom') {
                otherAmountInput.style.display = 'block';
                otherAmountInput.focus();

                // Remove previous listener and add new one
                otherAmountInput.removeEventListener('input', handleCustomAmountInput);
                otherAmountInput.addEventListener('input', handleCustomAmountInput);

                // Set sevaAmounts to current value
                sevaAmounts[seva] = parseInt(otherAmountInput.value) || 0;
                updateTotal();
                return;
            }

            // Not custom
            if (otherAmountInput) {
                otherAmountInput.style.display = 'none';
                otherAmountInput.value = '';
            }
            
            sevaAmounts[seva] = parseInt(amount);
            updateTotal();
        }
    });

    // Add event listeners to seva-checkboxes to show/hide seva-amounts
    const sevaCheckboxes = container.querySelectorAll('.seva-checkbox');
    sevaCheckboxes.forEach(function(checkbox) {
        checkbox.addEventListener('change', function() {
            const seva = checkbox.getAttribute('data-seva');
            const amountsDiv = document.getElementById(seva + '-amounts');

            if (checkbox.checked) {
                amountsDiv.style.display = 'grid';
            } else {
                amountsDiv.style.display = 'none';
                // Also reset the amount for this seva
                sevaAmounts[seva] = 0;
                // Remove active state from buttons and hide custom input
                if (amountsDiv) {
                    amountsDiv.querySelectorAll('.amount-btn').forEach(btn => btn.classList.remove('active'));
                    const otherAmountInput = amountsDiv.querySelector('.other-amount');
                    if (otherAmountInput) {
                        otherAmountInput.style.display = 'none';
                        otherAmountInput.value = '';
                    }
                }
                updateTotal();
            }
        });
    });
}


function submitFormDataToServer() {
    const form = document.getElementById('donationForm');
    const formData = new FormData(form);
    
    // Calculate total from sevaAmounts instead of display text
    const totalAmount = Object.values(sevaAmounts).reduce((sum, amount) => sum + amount, 0);
    

    
    // Add Razorpay details to form data if payment was successful
    console.log('Razorpay response in submitFormDataToServer:', razorpayResponse);
    if (razorpayResponse) {
        formData.append('razorpay_payment_id', razorpayResponse.razorpay_payment_id);
        formData.append('razorpay_order_id', razorpayResponse.razorpay_order_id);
        formData.append('razorpay_signature', razorpayResponse.razorpay_signature);
        console.log('Added Razorpay data to formData');
    } else {
        console.log('No razorpayResponse available');
    }
    
    formData.append('total_amount', totalAmount);
    
    for (const seva in sevaAmounts) {
        if (sevaAmounts[seva] > 0) {
            formData.append(`${seva}_amount`, sevaAmounts[seva]);
        }
    }
    

    
    fetch('process_donation.php', {
        method: 'POST',
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            showAlert('Donation successful! Thank you for your seva.', 'success');
            resetForm();
        } else {
            showAlert('Payment successful but server processing failed: ' + data.message, 'error');
        }
    })
    .catch(error => {
        console.error('Error:', error);
        showAlert('Payment successful but server processing failed. Please contact support.', 'error');
    })
    .finally(() => {
        const submitButton = document.querySelector('button[type="submit"]');
        submitButton.disabled = false;
        submitButton.innerHTML = 'Donate Now';
        razorpayResponse = null; // Clear the Razorpay response
    });
}

function resetForm() {
    const form = document.getElementById('donationForm');
    form.reset();
    document.getElementById('totalAmount').textContent = '₹0';
    document.querySelectorAll('.amount-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.other-amount').forEach(input => {
        input.style.display = 'none';
        input.value = '';
    });
    document.querySelectorAll('.seva-checkbox').forEach(checkbox => checkbox.checked = false);
    document.querySelectorAll('.seva-amounts').forEach(div => div.style.display = 'none');
    
    // Reset sevaAmounts
    for (const seva in sevaAmounts) {
        sevaAmounts[seva] = 0;
    }
}

function addFormValidation() {
    const want80gCheckbox = document.getElementById('want_80g');
    const panSection = document.getElementById('pan_section');
    if (!want80gCheckbox || !panSection) return;
    
    function togglePanSection() {
        if (want80gCheckbox.checked) {
            panSection.style.display = 'block';
            document.getElementById('donor_pan').setAttribute('required', 'required');
        } else {
            panSection.style.display = 'none';
            document.getElementById('donor_pan').removeAttribute('required');
        }
    }
    want80gCheckbox.addEventListener('change', togglePanSection);
    // Initialize on page load
    togglePanSection();
}

function addLoadingStates() {
    const form = document.getElementById('donationForm');
    const submitButton = form.querySelector('button[type="submit"]');
    
    form.addEventListener('submit', function(e) {
        if (submitButton) {
            submitButton.disabled = true;
            submitButton.innerHTML = 'Processing...';
        }
    });
}

function showAlert(message, type) {
    if (typeof Swal !== 'undefined') {
        Swal.fire({
            icon: type === 'success' ? 'success' : 'error',
            title: type === 'success' ? 'Thank you!' : 'Oops...',
            text: message,
            confirmButtonColor: '#8E2323',
        });
    } else {
        alert(message);
    }
}

// Razorpay configuration and payment logic
const razorpayOptions = {
    key: "rzp_test_BtAysK1yRiClyy", // Replace with your actual Razorpay key
    amount: 0, // Will be set dynamically
    currency: "INR",
    name: "ISKCON New Town",
    description: "Janmashtami Donation",
    image: "Logo.png", // Use the correct filename
    payment_capture: 1, // Auto capture payment
    handler: function(response) {
        console.log('Razorpay response received:', response);
        // Store Razorpay response globally
        razorpayResponse = response;
        // Add Razorpay details to the form before AJAX
        document.getElementById('razorpay_order_id').value = response.razorpay_order_id;
        document.getElementById('razorpay_payment_id').value = response.razorpay_payment_id;
        document.getElementById('razorpay_signature').value = response.razorpay_signature;
        console.log('Form values set:', {
            order_id: response.razorpay_order_id,
            payment_id: response.razorpay_payment_id,
            signature: response.razorpay_signature
        });
        submitFormDataToServer();
    },
    prefill: {
        name: "",
        email: "",
        contact: ""
    },
    theme: {
        color: "#8E2323"
    }
};

async function processPayment() {
    const form = document.getElementById('donationForm');
    const submitButton = form.querySelector('button[type="submit"]');
    const totalAmount = document.getElementById('totalAmount').textContent
        .replace('₹', '')
        .replace(/,/g, '');

    if (parseInt(totalAmount) < 101) {
        showAlert('Minimum donation amount is ₹101. Please select seva(s) with total amount of ₹101 or more.', 'error');
        submitButton.disabled = false;
        submitButton.innerHTML = 'Donate Now';
        return;
    }

    try {
        // Create Razorpay order first
        const orderResponse = await fetch('create_order.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: parseInt(totalAmount)
            })
        });

        const orderData = await orderResponse.json();
        
        if (orderData.error) {
            showAlert(orderData.error, 'error');
            submitButton.disabled = false;
            submitButton.innerHTML = 'Donate Now';
            return;
        }

        razorpayOptions.amount = parseInt(totalAmount) * 100;
        razorpayOptions.order_id = orderData.id; // Add the order_id
        razorpayOptions.prefill.name = document.getElementById('donor_name').value.trim();
        razorpayOptions.prefill.email = document.getElementById('donor_email').value.trim();
        razorpayOptions.prefill.contact = document.getElementById('donor_phone').value.trim();

        const rzp = new Razorpay(razorpayOptions);
        rzp.open();

        rzp.on('payment.failed', function(response) {
            showAlert('Payment failed. Please try again.', 'error');
            submitButton.disabled = false;
            submitButton.innerHTML = 'Donate Now';
        });
    } catch (error) {
        console.error('Error creating order:', error);
        showAlert('Error creating payment order. Please try again.', 'error');
        submitButton.disabled = false;
        submitButton.innerHTML = 'Donate Now';
    }
}

// Add form submission handler
document.addEventListener('DOMContentLoaded', function() {
    document.getElementById('donationForm').addEventListener('submit', function(e) {
        e.preventDefault(); // Prevent normal form submit
        processPayment();   // Call Razorpay payment
    });
});