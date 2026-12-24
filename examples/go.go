// Go 1.21+ — hanya pustaka standar.
// Jalankan: go run examples/go.go

package main

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

const base = "https://alfana.github.io/data-wilayah-indonesia/"

type Province struct {
	ID   string `json:"id"`
	Code string `json:"code"`
	Name string `json:"name"`
}

type Regency struct {
	ID         string `json:"id"`
	Code       string `json:"code"`
	ProvinceID string `json:"province_id"`
	Name       string `json:"name"`
	Type       string `json:"type"`
}

var client = &http.Client{Timeout: 15 * time.Second}

func get(path string, into any) error {
	res, err := client.Get(base + path)
	if err != nil {
		return err
	}
	defer res.Body.Close()

	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("%s menjawab HTTP %d", path, res.StatusCode)
	}
	return json.NewDecoder(res.Body).Decode(into)
}

func main() {
	var provinces []Province
	if err := get("api/provinces.json", &provinces); err != nil {
		panic(err)
	}
	fmt.Printf("%d provinsi\n", len(provinces))

	for _, p := range provinces {
		if p.Name != "Jawa Barat" {
			continue
		}
		var regencies []Regency
		if err := get("api/regencies/"+p.ID+".json", &regencies); err != nil {
			panic(err)
		}
		fmt.Printf("%s: %d kabupaten/kota\n", p.Name, len(regencies))
	}
}
