
document.addEventListener("DOMContentLoaded", function () {

    const modal = document.getElementById("detailModal");
    const closeButton = document.getElementById("closeDetail");

    const buttons = document.querySelectorAll(".detail-produk");

    console.log("Jumlah tombol detail:", buttons.length);

    buttons.forEach(function(button) {

        button.addEventListener("click", function() {

            document.getElementById("detailName").textContent =
                this.dataset.name;

            document.getElementById("detailPrice").textContent =
                this.dataset.price;

            document.getElementById("detailDescription").textContent =
                this.dataset.description;

            document.getElementById("detailCalories").textContent =
                this.dataset.calories;

            const list = document.getElementById("detailIngredients");

            list.innerHTML = "";

            const ingredients = this.dataset.ingredients.split("|");

            ingredients.forEach(function(item) {

                const li = document.createElement("li");
                li.textContent = item.trim();

                list.appendChild(li);

            });

            modal.classList.add("active");

        });

    });

    closeButton.addEventListener("click", function() {
        modal.classList.remove("active");
    });

    modal.addEventListener("click", function(event) {

        if (event.target === modal) {
            modal.classList.remove("active");
        }

    });

});
